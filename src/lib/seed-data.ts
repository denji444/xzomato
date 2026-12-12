export type RestaurantSeed = {
  name: string;
  slug: string;
  description: string;
  cuisines: string[];
  rating: number;
  reviewCount: number;
  deliveryTimeMins: number;
  costForTwo: number;
  isPureVeg: boolean;
  offerText: string;
  isOpen: boolean;
  coverImage: string;
  location: { address: string; area: string; city: string; lat: number; lng: number };
};

const places = [
  ["Butt Karahi", "butt-karahi", "Smoky, slow-cooked karahi made the Lahori way.", ["Pakistani", "Karahi", "BBQ"], 4.5, 3280, 29, 1800, false, "20% OFF up to Rs. 300", 31.5204, 74.3587],
  ["Biryani Express", "biryani-express", "Aromatic dum biryani, layered fresh every morning.", ["Biryani", "Pakistani"], 4.3, 1910, 25, 1200, false, "Free delivery", 31.5158, 74.3492],
  ["Smash House", "smash-house", "Juicy smash burgers with crisp edges and bold sauces.", ["Burgers", "Fast Food"], 4.2, 1460, 32, 1600, false, "Rs. 200 OFF", 31.5262, 74.3655],
  ["La Pizzeria", "la-pizzeria", "Hand-stretched pizza with a slow-fermented crust.", ["Pizza", "Italian"], 4.4, 2100, 35, 2200, false, "Buy 1 Get 1", 31.5089, 74.3633],
  ["Wok & Roll", "wok-and-roll", "Fresh wok-fired Chinese favourites and noodles.", ["Chinese", "Asian"], 4.1, 980, 28, 1400, false, "15% OFF", 31.5312, 74.3476],
  ["Green Bowl", "green-bowl", "Bright, nourishing bowls with locally sourced produce.", ["Healthy", "Salads"], 4.6, 740, 24, 1700, true, "Free delivery", 31.5173, 74.3718],
  ["Chai Junction", "chai-junction", "Comforting chai, snacks and sweet treats all day.", ["Desserts", "Cafe"], 4.0, 1120, 22, 900, true, "10% OFF", 31.5114, 74.3458],
  ["Tandoori Trail", "tandoori-trail", "Clay-oven classics, marinated overnight.", ["BBQ", "Tandoori", "Pakistani"], 4.3, 1670, 38, 2000, false, "Rs. 250 OFF", 31.5351, 74.3591],
  ["Noodle Nation", "noodle-nation", "Slurp-worthy noodles, dumplings and Asian comfort food.", ["Chinese", "Noodles"], 4.2, 890, 31, 1500, false, "Free delivery", 31.5018, 74.3534],
] as const;

export const restaurants: RestaurantSeed[] = places.map((p) => ({
  name: p[0], slug: p[1], description: p[2], cuisines: [...p[3]], rating: p[4], reviewCount: p[5],
  deliveryTimeMins: p[6], costForTwo: p[7], isPureVeg: p[8], offerText: p[9], isOpen: true,
  coverImage: `/images/restaurants/${p[1]}.jpg`,
  location: { address: `${p[0]} — ${p[10] === 31.5204 ? "MM Alam Road" : "Gulberg"}, Lahore`, area: "Gulberg", city: "Lahore", lat: p[10], lng: p[11] },
}));

const foods = [
  ["Chef's Special", "A signature favourite, cooked fresh with the restaurant's house spices.", "Recommended", 680, false, true],
  ["Crispy Chicken Bites", "Marinated overnight, grilled or fried until tender, with a house dip.", "Starters", 480, false, true],
  ["Garden Fresh Salad", "Freshly chopped seasonal vegetables with a bright lemon dressing.", "Starters", 420, true, false],
  ["Smoky Masala Bowl", "A hearty house favourite made with aromatic spices and served fresh.", "Mains", 790, false, true],
  ["Classic Veg Delight", "Tender ingredients cooked with fresh aromatics and a rich house sauce.", "Mains", 590, true, false],
  ["Family Feast Combo", "A generous shareable combo featuring signature favourites and sides.", "Combos", 1490, false, true],
  ["Mint Lemonade", "A cool, refreshing drink made fresh to order.", "Beverages", 220, true, false],
  ["Chocolate Fudge Cake", "A rich dessert with a soft, indulgent centre.", "Desserts", 360, true, false],
  ["Mango Kulfi", "A traditional sweet treat made fresh and served chilled.", "Desserts", 280, true, false],
] as const;

const dishNames = [
  ["Lahori Chicken Karahi", "Chicken Malai Boti", "Kachumber Salad", "Chicken White Karahi", "Mutton Karahi", "Lahori Family Platter", "Mint Raita", "Shahi Tukray", "Gulab Jamun"],
  ["Chicken Dum Biryani", "Chicken Shami Kebab", "Fresh Kachumber", "Beef Pulao", "Sindhi Biryani", "Biryani Family Box", "Sweet Lassi", "Zarda", "Kheer"],
  ["Double Smash Beef Burger", "Crispy Chicken Tenders", "Loaded Fries", "Classic Cheeseburger", "Spicy Chicken Burger", "Smash House Combo", "Lemon Iced Tea", "Chocolate Brownie", "New York Cheesecake"],
  ["Margherita Pizza", "Garlic Bread", "Caprese Salad", "Pepperoni Pizza", "Four Cheese Pizza", "Pizza Night Combo", "Sparkling Lemonade", "Tiramisu", "Chocolate Lava Cake"],
  ["Chicken Chow Mein", "Crispy Spring Rolls", "Cucumber Sesame Salad", "Chicken Manchurian", "Szechuan Fried Rice", "Wok Family Combo", "Iced Jasmine Tea", "Mango Pudding", "Fortune Cookies"],
  ["Harvest Quinoa Bowl", "Avocado Hummus Toast", "Garden Greens Salad", "Grilled Tofu Bowl", "Roasted Veggie Bowl", "Green Nourish Combo", "Cold-Pressed Lemonade", "Chia Seed Pudding", "Date & Almond Bites"],
  ["House Masala Chai", "Aloo Samosa", "Cucumber Sandwich", "Chicken Club Sandwich", "Masala Omelette", "Chai-Time Snack Box", "Karak Chai", "Chocolate Fudge Cake", "Mango Kulfi"],
  ["Tandoori Chicken Tikka", "Seekh Kebab", "Smoky Paneer Tikka", "Tandoori Roti & Chicken Handi", "Lamb Chops", "Tandoori Mixed Grill", "Mint Lemon Soda", "Rabri", "Gajar Halwa"],
  ["Chicken Hakka Noodles", "Chicken Dumplings", "Asian Slaw", "Chilli Garlic Noodles", "Beef Black Pepper Noodles", "Noodle Nation Feast", "Lychee Iced Tea", "Mango Sago", "Sesame Balls"],
] as const;
const vegFlags = [
  [false, false, true, false, false, false, true, true, true],
  [false, false, true, false, false, false, true, true, true],
  [false, false, true, false, false, false, true, true, true],
  [true, true, true, false, true, false, true, true, true],
  [false, true, true, false, false, false, true, true, true],
  [true, true, true, true, true, true, true, true, true],
  [true, true, true, false, true, true, true, true, true],
  [false, false, true, false, false, false, true, true, true],
  [false, false, true, true, false, false, true, true, true],
] as const;

export type MenuSeed = { name: string; description: string; category: string; price: number; isVeg: boolean; isBestseller: boolean; isAvailable: boolean; image: string };

export function menuForRestaurant(index: number): MenuSeed[] {
  return foods.map((food, foodIndex) => ({
    name: dishNames[index][foodIndex],
    description: food[1], category: food[2], price: food[3] + ((index * 35 + foodIndex * 12) % 120),
    isVeg: vegFlags[index][foodIndex], isBestseller: food[5], isAvailable: true,
    image: `/images/menu/item-${((index * 9 + foodIndex) % 24) + 1}.jpg`,
  }));
}
