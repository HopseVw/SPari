import { ArrowDown, Minus, Plus } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image, Pressable, ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { categories, formatPrice, products } from './catalog';
import { Button, Copy, Heading, colors, fonts } from './ui';

const hero = require('../assets/hero.jpg');
const gap = 14;

export function MenuScreen({
  width, compact, selected, onSelect, cart, onChange, onBrowse, onMenuLayout,
}: {
  width: number;
  compact: boolean;
  selected: string;
  onSelect: (category: string) => void;
  cart: Record<string, number>;
  onChange: (id: string, delta: number) => void;
  onBrowse: () => void;
  onMenuLayout: (event: LayoutChangeEvent) => void;
}) {
  const columns = width >= 980 ? 4 : width >= 680 ? 3 : 2;
  const cardWidth = (width - gap * (columns - 1)) / columns;
  const stacked = width < 555;
  const narrow = width < 330;
  const medium = !stacked && width < 850;
  const visible = selected === categories[0] ? products : products.filter((p) => p.category === selected);

  return (
    <>
      <View style={[styles.hero, stacked && styles.heroCompact]}>
        <Image source={hero} resizeMode="cover" style={stacked ? styles.heroPhotoCompact : styles.heroPhoto} />
        <LinearGradient
          pointerEvents="none"
          colors={stacked ? ['#a70929', '#a70929', '#a7092900'] : ['#a70929', '#ad0828', '#ad082800']}
          locations={stacked ? [0, 0.35, 0.62] : [0, 0.37, 0.64]}
          start={{ x: 0, y: 0 }}
          end={stacked ? { x: 0, y: 1 } : { x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.heroContent, stacked && styles.heroContentCompact, medium && styles.heroContentMedium]}>
          <Copy style={styles.heroEyebrow}>КУРИЦА В ХРУСТЯЩЕЙ ПАНИРОВКЕ</Copy>
          <Heading style={[styles.heroTitle, stacked && styles.heroTitleCompact, narrow && styles.heroTitleNarrow, medium && styles.heroTitleMedium]}>
            {'ХРУСТ В КАЖДОМ\nКУСОЧКЕ'}
          </Heading>
          <Copy style={styles.heroCopy}>Выберите любимое и заберите заказ на месте.</Copy>
          <Button variant="light" onPress={onBrowse} style={styles.heroButton}>
            <Copy style={styles.heroButtonText}>Смотреть меню</Copy>
            <ArrowDown color={colors.red} size={17} />
          </Button>
        </View>
      </View>

      <View onLayout={onMenuLayout} style={styles.catalog}>
        <View style={styles.catalogTitle}>
          <View style={styles.titleAccent} />
          <Heading style={compact ? styles.compactTitle : undefined}>МЕНЮ</Heading>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categories}>
          {categories.map((category) => {
            const active = selected === category;
            return (
              <Pressable
                key={category}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => onSelect(category)}
                style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && styles.pressed]}
              >
                <Copy style={[styles.chipText, active && styles.chipTextActive]}>{category}</Copy>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.grid}>
          {visible.map((product) => {
            const quantity = cart[product.id] ?? 0;
            return (
              <View key={product.id} style={[styles.card, { width: cardWidth }]}>
                <Image source={product.photo} resizeMode="cover" style={styles.productPhoto} />
                <View style={[styles.cardBody, compact && styles.cardBodyCompact]}>
                  <Copy style={[styles.productName, compact && styles.productNameCompact]}>{product.name}</Copy>
                  <Copy style={styles.productDescription}>{product.description}</Copy>
                  <View style={styles.cardFooter}>
                    <Copy style={[styles.price, compact && styles.priceCompact]}>{formatPrice(product.price)}</Copy>
                    {quantity ? (
                      <QuantityControl
                        name={product.name}
                        quantity={quantity}
                        onChange={(delta) => onChange(product.id, delta)}
                        compact={compact}
                      />
                    ) : (
                      <Button
                        label={`Добавить в корзину: ${product.name}`}
                        onPress={() => onChange(product.id, 1)}
                        style={styles.addButton}
                      >
                        <Plus size={19} color={colors.white} />
                      </Button>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </>
  );
}

export function QuantityControl({ name, quantity, onChange, compact = false, disabled = false }: {
  name: string;
  quantity: number;
  onChange: (delta: number) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Уменьшить количество: ${name}`}
        disabled={disabled}
        onPress={() => onChange(-1)}
        style={({ pressed }) => [styles.step, compact && styles.stepCompact, pressed && styles.pressed]}
      >
        <Minus color={colors.red} size={15} />
      </Pressable>
      <Copy style={styles.count}>{quantity}</Copy>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Увеличить количество: ${name}`}
        disabled={disabled || quantity >= 20}
        onPress={() => onChange(1)}
        style={({ pressed }) => [styles.step, compact && styles.stepCompact, pressed && styles.pressed, quantity >= 20 && styles.pressed]}
      >
        <Plus color={colors.red} size={15} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { minHeight: 420, backgroundColor: '#a70929', borderRadius: 22, overflow: 'hidden', justifyContent: 'center' },
  heroCompact: { minHeight: 444, justifyContent: 'flex-start', borderRadius: 18 },
  heroPhoto: { position: 'absolute', right: 0, top: 0, height: '100%', width: '64%' },
  heroPhotoCompact: { position: 'absolute', bottom: 0, right: 0, height: '60%', width: '100%' },
  heroContent: { marginLeft: 52, paddingVertical: 36, alignItems: 'flex-start' },
  heroContentCompact: { marginLeft: 22, marginRight: 20, paddingTop: 23, paddingBottom: 0 },
  heroContentMedium: { marginLeft: 26 },
  heroEyebrow: { fontFamily: fonts.bold, color: '#ffe5df', fontSize: 11, letterSpacing: 1.5 },
  heroTitle: { color: colors.white, fontSize: 68, lineHeight: 75, marginTop: 12, marginBottom: 12, letterSpacing: -1.2 },
  heroTitleCompact: { fontSize: 40, lineHeight: 45, marginTop: 7, marginBottom: 7, letterSpacing: -0.75 },
  heroTitleNarrow: { fontSize: 33, lineHeight: 39 },
  heroTitleMedium: { fontSize: 51, lineHeight: 58 },
  heroCopy: { color: '#ffe6e3', fontSize: 14, fontFamily: fonts.medium, maxWidth: 350 },
  heroButton: { marginTop: 19, minHeight: 43 },
  heroButtonText: { fontFamily: fonts.bold, color: colors.red },
  catalog: { paddingTop: 30, paddingBottom: 16 },
  catalogTitle: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 15 },
  titleAccent: { width: 5, height: 25, borderRadius: 2, backgroundColor: colors.red },
  compactTitle: { fontSize: 31, lineHeight: 37 },
  categories: { gap: 8, paddingBottom: 17 },
  chip: {
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, paddingVertical: 9,
    paddingHorizontal: 15, borderRadius: 30, minHeight: 41, justifyContent: 'center',
  },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontFamily: fonts.bold, fontSize: 13 },
  chipTextActive: { color: colors.white },
  pressed: { opacity: 0.65 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap },
  card: { borderRadius: 15, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  productPhoto: { width: '100%', aspectRatio: 1.16, backgroundColor: colors.photo },
  cardBody: { flex: 1, gap: 5, padding: 14 },
  cardBodyCompact: { padding: 9 },
  productName: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  productNameCompact: { fontSize: 14, lineHeight: 19 },
  productDescription: { color: colors.muted, fontSize: 12, lineHeight: 17, minHeight: 40, flex: 1 },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 4, minHeight: 37 },
  price: { fontSize: 17, fontFamily: fonts.bold },
  priceCompact: { fontSize: 14 },
  addButton: { minHeight: 36, width: 38, paddingVertical: 0, paddingHorizontal: 0, borderRadius: 9 },
  stepper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fae9e9', borderRadius: 9 },
  step: { height: 36, width: 34, justifyContent: 'center', alignItems: 'center' },
  stepCompact: { height: 32, width: 26 },
  count: { minWidth: 20, textAlign: 'center', fontFamily: fonts.bold, color: colors.red, fontSize: 13 },
});
