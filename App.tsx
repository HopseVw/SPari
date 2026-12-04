import { Manrope_400Regular, Manrope_600SemiBold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { Oswald_700Bold } from '@expo-google-fonts/oswald';
import { useFonts } from 'expo-font';
import { MapPin, ShoppingBag } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StatusBar, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Cart } from './src/Cart';
import { MenuScreen } from './src/MenuScreen';
import { OrdersScreen } from './src/OrdersScreen';
import { loadOrders, placeOrder, type Order } from './src/api';
import { categories, formatPrice, products } from './src/catalog';
import { Button, Copy, Logo, colors, fonts } from './src/ui';

type Page = 'menu' | 'orders';
const maxWidth = 1180;

export default function App() {
  const [loaded, fontError] = useFonts({
    Manrope_400Regular, Manrope_600SemiBold, Manrope_800ExtraBold, Oswald_700Bold,
  });
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      {loaded || fontError ? <Storefront /> : <View style={styles.loading}><ActivityIndicator color={colors.red} /></View>}
    </SafeAreaProvider>
  );
}

function Storefront() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = width < 650;
  const padding = compact ? 14 : 28;
  const [layoutWidth, setLayoutWidth] = useState(0);
  const innerWidth = layoutWidth || Math.min(maxWidth, width - padding * 2 - insets.left - insets.right);
  const scroll = useRef<ScrollView>(null);
  const menuY = useRef(0);
  const [page, setPage] = useState<Page>('menu');
  const [category, setCategory] = useState(categories[0]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cartError, setCartError] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const submittingRef = useRef(false);
  const attempt = useRef<{ key: string; id: string } | null>(null);

  const items = products.flatMap((item) => cart[item.id] ? [{ ...item, quantity: cart[item.id] }] : []);
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const quantity = items.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    if (page !== 'orders') return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function update() {
      try {
        const result = await loadOrders();
        if (active) {
          setOrders(result);
          setOrdersError(null);
        }
      } catch (error) {
        if (active) setOrdersError(message(error));
      } finally {
        if (active) {
          setOrdersLoading(false);
          timer = setTimeout(update, 2000);
        }
      }
    }

    void update();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, refresh]);

  function navigate(next: Page) {
    if (next === 'orders' && page !== 'orders' && orders.length === 0) setOrdersLoading(true);
    setPage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function changeQuantity(id: string, delta: number) {
    if (submittingRef.current) return;
    setCartError(null);
    setCart((current) => ({ ...current, [id]: Math.min(20, Math.max(0, (current[id] ?? 0) + delta)) }));
  }

  async function submit() {
    if (submittingRef.current || items.length === 0) return;
    submittingRef.current = true;
    setSubmitting(true);
    setCartError(null);
    const lines = items.map(({ id, quantity }) => ({ id, quantity }));
    const key = JSON.stringify(lines);
    if (attempt.current?.key !== key) {
      attempt.current = {
        key,
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`,
      };
    }
    try {
      const order = await placeOrder(attempt.current.id, lines);
      setOrders((current) => [order, ...current.filter((item) => item.id !== order.id)]);
      setOrdersError(null);
      setCart({});
      setCartOpen(false);
      attempt.current = null;
      setRefresh((value) => value + 1);
      navigate('orders');
    } catch (error) {
      setCartError(message(error));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={[styles.gutter, { paddingHorizontal: padding }]}>
          <View style={[styles.shell, styles.headerRow, compact && styles.headerCompact]}>
            <Pressable accessibilityRole="button" accessibilityLabel="Хруст — открыть меню" onPress={() => navigate('menu')}>
              <Logo />
            </Pressable>
            <View style={[styles.nav, compact && styles.navCompact]}>
              {!compact && <NavItem label="Меню" active={page === 'menu'} onPress={() => navigate('menu')} />}
              <NavItem label="Мои заказы" active={page === 'orders'} onPress={() => navigate('orders')} />
            </View>
            <Button
              label={quantity ? `Открыть корзину, товаров: ${quantity}` : 'Открыть корзину'}
              onPress={() => setCartOpen(true)}
              style={compact ? styles.cartCompact : styles.cartButton}
            >
              <ShoppingBag color={colors.white} size={19} />
              {!compact && <Copy style={styles.cartText}>{quantity ? formatPrice(total) : 'Корзина'}</Copy>}
              {!!quantity && <Copy style={styles.cartCount}>{quantity}</Copy>}
            </Button>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scroll}
        style={styles.scroll}
        contentContainerStyle={[styles.gutter, { paddingHorizontal: padding, paddingBottom: 28 + insets.bottom }]}
      >
        <View style={[styles.shell, styles.main]} onLayout={({ nativeEvent }) => setLayoutWidth(nativeEvent.layout.width)}>
          <View style={styles.pickup}>
            <MapPin size={16} color={colors.red} />
            <Copy style={styles.pickupText}>Самовывоз</Copy>
          </View>
          {page === 'menu' ? (
            <MenuScreen
              width={innerWidth}
              compact={compact}
              selected={category}
              onSelect={setCategory}
              cart={cart}
              onChange={changeQuantity}
              onBrowse={() => scroll.current?.scrollTo({ y: menuY.current + 14, animated: true })}
              onMenuLayout={({ nativeEvent }) => { menuY.current = nativeEvent.layout.y; }}
            />
          ) : (
            <OrdersScreen
              orders={orders}
              loading={ordersLoading}
              error={ordersError}
              onBrowse={() => navigate('menu')}
              onRetry={() => setRefresh((value) => value + 1)}
            />
          )}
        </View>
      </ScrollView>

      <Cart
        visible={cartOpen}
        compact={compact}
        items={items}
        total={total}
        submitting={submitting}
        error={cartError}
        onChange={changeQuantity}
        onClose={() => {
          if (!submittingRef.current) setCartOpen(false);
        }}
        onBrowse={() => {
          setCartOpen(false);
          navigate('menu');
        }}
        onSubmit={submit}
      />
    </SafeAreaView>
  );
}

function NavItem({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.navItem, active && styles.navActive, pressed && styles.navPressed]}
    >
      <Copy style={[styles.navText, active && styles.navTextActive]}>{label}</Copy>
    </Pressable>
  );
}

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось связаться с кухней. Попробуйте ещё раз.';
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  screen: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.white, borderBottomWidth: 1, borderColor: colors.border },
  gutter: { alignItems: 'center' },
  shell: { width: '100%', maxWidth },
  headerRow: { minHeight: 75, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headerCompact: { minHeight: 63, gap: 6 },
  nav: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  navCompact: { justifyContent: 'flex-end' },
  navItem: { borderRadius: 9, paddingHorizontal: 13, minHeight: 40, justifyContent: 'center' },
  navActive: { backgroundColor: '#f9e9eb' },
  navPressed: { opacity: 0.65 },
  navText: { fontFamily: fonts.bold, fontSize: 13 },
  navTextActive: { color: colors.darkRed },
  cartButton: { minHeight: 42, borderRadius: 9 },
  cartCompact: { minHeight: 41, paddingHorizontal: 11, paddingVertical: 6, gap: 4, borderRadius: 9 },
  cartText: { color: colors.white, fontFamily: fonts.bold, fontSize: 13 },
  cartCount: {
    color: colors.darkRed, backgroundColor: colors.white, fontFamily: fonts.bold,
    minWidth: 18, borderRadius: 12, textAlign: 'center', fontSize: 11, lineHeight: 18,
  },
  scroll: { flex: 1 },
  main: { paddingTop: 13 },
  pickup: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, marginBottom: 10 },
  pickupText: { color: colors.muted, fontFamily: fonts.bold, fontSize: 12 },
});
