import { ArrowRight, Check, Clock3, CookingPot, ReceiptText } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { Order } from './api';
import { formatPrice, orderNumber } from './catalog';
import { Button, Copy, Heading, colors, fonts } from './ui';

const statusInfo = {
  queued: { text: 'В очереди', icon: Clock3, ink: '#795314', surface: '#faedcf' },
  cooking: { text: 'Готовится', icon: CookingPot, ink: colors.darkRed, surface: '#fbe5e8' },
  ready: { text: 'Готов', icon: Check, ink: '#236142', surface: '#e5f4e8' },
};

const dateFormat = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
});

export function OrdersScreen({ orders, loading, error, onBrowse, onRetry }: {
  orders: Order[];
  loading: boolean;
  error: string | null;
  onBrowse: () => void;
  onRetry: () => void;
}) {
  return (
    <View style={styles.screen}>
      <Heading style={styles.title}>МОИ ЗАКАЗЫ</Heading>
      {error && (
        <View accessibilityRole="alert" style={styles.error}>
          <Copy style={styles.errorText}>{error}</Copy>
          <Button variant="outline" onPress={onRetry}>Обновить</Button>
        </View>
      )}
      {loading && orders.length === 0 && !error && <ActivityIndicator color={colors.red} style={styles.loading} />}
      {orders.length === 0 && !loading && !error && (
        <View style={styles.empty}>
          <ReceiptText size={30} color={colors.red} />
          <Copy style={styles.emptyTitle}>У вас пока нет заказов</Copy>
          <Button onPress={onBrowse}>
            <Copy style={styles.whiteBold}>Открыть меню</Copy>
            <ArrowRight size={17} color={colors.white} />
          </Button>
        </View>
      )}
      {orders.map((order) => {
        const status = statusInfo[order.status];
        const Icon = status.icon;
        return (
          <View key={order.id} style={styles.order}>
            <View style={styles.orderHeader}>
              <View>
                <Copy style={styles.number}>Заказ {orderNumber(order.id)}</Copy>
                <Copy style={styles.date}>{dateFormat.format(order.createdAt)}</Copy>
              </View>
              <View style={[styles.badge, { backgroundColor: status.surface }]} accessibilityLiveRegion="polite">
                <Icon color={status.ink} size={15} />
                <Copy style={[styles.badgeText, { color: status.ink }]}>{status.text}</Copy>
              </View>
            </View>
            <View style={styles.orderLines}>
              {order.items.map((item) => (
                <View key={item.id} style={styles.orderLine}>
                  <Copy style={styles.itemName}>{item.quantity} × {item.name}</Copy>
                  <Copy>{formatPrice(item.price * item.quantity)}</Copy>
                </View>
              ))}
            </View>
            <View style={styles.orderFooter}>
              <Copy style={styles.date}>
                {order.status === 'queued' ? `Заказов впереди: ${order.ahead}`
                  : order.status === 'ready' ? 'Можно забрать' : 'Самовывоз'}
              </Copy>
              <Copy style={styles.total}>{formatPrice(order.total)}</Copy>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingTop: 8, gap: 15 },
  title: { marginBottom: 5 },
  loading: { paddingVertical: 30 },
  error: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between',
    gap: 10, padding: 12, backgroundColor: '#fbe5e8', borderRadius: 11,
  },
  errorText: { color: colors.darkRed },
  empty: {
    borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    alignItems: 'center', gap: 16, paddingVertical: 38, paddingHorizontal: 16,
  },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 18 },
  whiteBold: { color: colors.white, fontFamily: fonts.bold },
  order: { borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 13 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 9 },
  number: { fontFamily: fonts.bold, fontSize: 19, lineHeight: 24 },
  date: { color: colors.muted, fontSize: 13 },
  badge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 5 },
  badgeText: { fontFamily: fonts.bold, fontSize: 12 },
  orderLines: { gap: 5 },
  orderLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  itemName: { flex: 1 },
  orderFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6, borderTopWidth: 1, borderColor: colors.border, paddingTop: 10 },
  total: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24 },
});
