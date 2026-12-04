import type { ImageSourcePropType } from 'react-native';
import menu from '../shared/menu.json';

const photos: Record<string, ImageSourcePropType> = {
  burger: require('../assets/burger.jpg'),
  wings: require('../assets/wings.jpg'),
  strips: require('../assets/strips.jpg'),
  fries: require('../assets/fries.jpg'),
  wrap: require('../assets/wrap.jpg'),
  cola: require('../assets/cola.jpg'),
};

export const categories = ['Всё меню', 'Бургеры', 'Курица', 'Роллы', 'Гарниры', 'Напитки'];
export const products = menu.map((item) => ({ ...item, photo: photos[item.id] }));
export type Product = typeof products[number];
export type CartItem = Product & { quantity: number };

export const formatPrice = (amount: number) => `${amount.toLocaleString('ru-RU')} ₽`;
export const orderNumber = (id: number) => '#' + String(id).padStart(3, '0');
