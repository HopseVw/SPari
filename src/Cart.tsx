import { ShoppingBag, X } from 'lucide-react-native';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatPrice, type CartItem } from './catalog';
import { QuantityControl } from './MenuScreen';
import { Button, Copy, Heading, colors, fonts } from './ui';

export function Cart({
  visible, compact, items, total, submitting, error, onClose, onBrowse, onChange, onSubmit,
}: {
  visible: boolean;
  compact: boolean;
  items: CartItem[];
  total: number;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onBrowse: () => void;
  onChange: (id: string, delta: number) => void;
  onSubmit: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, compact && styles.backdropCompact]}>
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no"
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <SafeAreaView
          edges={compact ? ['bottom', 'left', 'right'] : []}
          style={[styles.panel, compact && styles.panelCompact]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <Heading style={styles.title}>Корзина</Heading>
            <Button label="Закрыть корзину" variant="outline" onPress={onClose} disabled={submitting} style={styles.close}>
              <X size={20} color={colors.ink} />
            </Button>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.lines}>
            {items.length > 0 ? items.map((item) => (
              <View key={item.id} style={styles.line}>
                <Image source={item.photo} style={styles.thumbnail} />
                <View style={styles.detail}>
                  <Copy style={styles.emphasis}>{item.name}</Copy>
                  <Copy style={styles.linePrice}>{formatPrice(item.price * item.quantity)}</Copy>
                </View>
                <QuantityControl
                  name={item.name}
                  quantity={item.quantity}
                  onChange={(delta) => onChange(item.id, delta)}
                  disabled={submitting}
                  compact
                />
              </View>
            )) : (
              <View style={styles.empty}>
                <ShoppingBag size={28} color={colors.red} />
                <Copy style={styles.emphasis}>Корзина пуста</Copy>
                <Copy style={styles.linePrice}>Добавьте блюда из меню.</Copy>
              </View>
            )}
          </ScrollView>
          <View style={styles.footer}>
            {items.length > 0 ? (
              <>
                <View style={styles.total}>
                  <Copy style={styles.emphasis}>Итого</Copy>
                  <Copy style={styles.totalPrice}>{formatPrice(total)}</Copy>
                </View>
                {error && <View accessibilityRole="alert"><Copy style={styles.error}>{error}</Copy></View>}
                <Button onPress={onSubmit} disabled={submitting}>
                  {submitting ? 'Отправляем заказ…' : 'Заказать на самовывоз'}
                </Button>
              </>
            ) : <Button onPress={onBrowse}>Открыть меню</Button>}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, backgroundColor: '#21171787', alignItems: 'center', justifyContent: 'center', padding: 18,
  },
  backdropCompact: { justifyContent: 'flex-end', padding: 0 },
  panel: {
    width: '100%', maxWidth: 480, maxHeight: '85%', backgroundColor: colors.white,
    borderRadius: 19, paddingHorizontal: 22, paddingTop: 16, paddingBottom: 16,
  },
  panelCompact: { maxWidth: 600, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingHorizontal: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  title: { fontSize: 28, lineHeight: 34 },
  close: { width: 43, minHeight: 43, paddingHorizontal: 0, paddingVertical: 0 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  lines: { paddingBottom: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.border },
  thumbnail: { width: 54, height: 54, borderRadius: 8, backgroundColor: colors.photo },
  detail: { flex: 1, gap: 3 },
  emphasis: { fontFamily: fonts.bold, fontSize: 15 },
  linePrice: { color: colors.muted, fontSize: 13 },
  empty: { alignItems: 'center', gap: 7, padding: 27 },
  footer: { paddingTop: 12, gap: 12 },
  total: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalPrice: { fontFamily: fonts.bold, fontSize: 21, lineHeight: 25 },
  error: { color: colors.darkRed },
});
