import type { MenuItem } from "@/lib/home-data";

// Match exact source text so a menu edit never inherits an outdated ingredient list.
const translations = new Map(Object.entries({
  "Gebäck, Hummus, Oliven, Tomaten, Gurken, Käse, Putenschinken": "Bread rolls, hummus, olives, tomatoes, cucumber, cheese and turkey ham",
  "Gebäck, Hummus, vegane Wurstspezialität, Oliven, Tomaten, Gurken, vegane Käsealternative": "Bread rolls, hummus, vegan cold cuts, olives, tomatoes, cucumber and vegan cheese",
  "Tunfisch, Zwiebeln, Tomaten, Käse, Tartar Sauce": "Tuna, onions, tomatoes, cheese and tartar sauce",
  "Mozzarella, frische Tomaten, Basilikum, Olivenöl, Pesto": "Mozzarella, fresh tomatoes, basil, olive oil and pesto",
  "Vegane Creme, 7 Gemüsesorten": "Vegan cream and seven vegetables",
  "Tropical, Holunder-Minze, Ingwer Honig Minze": "Tropical, elderflower and mint, or ginger, honey and mint",
  "Kaffee, Whiskey, Schlagobers": "Coffee, whiskey and whipped cream",
  "Kaffee, Mozart Schokolikör, Schlagobers": "Coffee, Mozart chocolate liqueur and whipped cream",
  "Vodka, Pfrirsichlikör, Ananassaft, Cranberrysaft": "Vodka, peach liqueur, pineapple juice and cranberry juice",
  "Mangopüree, Prosecco, Soda": "Mango purée, prosecco and soda water",
  "Tequila, Aperol, Elderflower Liqeur, \nlemon juice, Angostura Bitter": "Tequila, Aperol, elderflower liqueur, lemon juice and Angostura bitters",
  "Tequila, Triple Sec, Limettensaft, Pink Graperuit": "Tequila, triple sec, lime juice and pink grapefruit",
  "Passionsfruchtlikör,  Vanillesirup,  Prosecco, Soda": "Passion fruit liqueur, vanilla syrup, prosecco and soda water",
  "Weißer Rum, Cream Limoncello, Sahne, Maracujasaft, Orangensaft": "White rum, cream limoncello, cream, passion fruit juice and orange juice",
  "Ciabatta Tomate Mozzarella mit Pesto": "Tomato and mozzarella ciabatta with pesto",
  "Flammkuchen Elsässer Art": "Alsatian tarte flambée",
  "Flammkuchen Mediterran": "Mediterranean tarte flambée",
  "Hummus-Teller mit Gebäck": "Hummus with bread",
  "Nachos mit Spicy Cheese Dip": "Nachos with spicy cheese dip",
  "Apfelmus Waffel | Applesauce Waffle": "Applesauce Waffle",
  "Apfelmus, Zimt, Schlagobers, Zucker / Applesauce, Cinnamon, whipped Cream and Sugar": "Applesauce, cinnamon, whipped cream and sugar",
  "Orientalisches Frühstück | Oriental Breakfast": "Oriental Breakfast",
  "Schokolade Waffel | Chocolate Waffle": "Chocolate Waffle",
  "Frische Früchte, Schokolade, Schlagobers / fresh Fruit, chocolate and whipped Cream": "Fresh fruit, chocolate and whipped cream",
  "Veganes Frühstück | Vegan Breakfast": "Vegan Breakfast",
  "Ciabatta Thunfisch mit Tartar | Tuna Ciabatta with Tartar": "Tuna Ciabatta with Tartar",
  "Speck, Zwiebel / Bacon, Onion": "Bacon and onion",
  "Hirtenkäse, Paprika, Zucchini / Feta Cheese, Peppers, Zucchini": "Feta cheese, peppers and zucchini",
  "Veganer Flammkuchen mit Gemüse | Vegan Tarte Flambée with Veggies": "Vegan Tarte Flambée with Veggies",
  "Hausgemachte Limonaden | Homemade lemonades": "Homemade lemonades",
  "Türkischer Kaffee | Turkish coffee": "Turkish coffee",
  "aus der Familien-Rösterei „Tok\" in Adana | from the family roastery \"Tok\" in Adana": "from the family roastery \"Tok\" in Adana"
}));

export function englishMenu(items: MenuItem[]) {
  return items.map(item => ({
    ...item,
    name: translations.get(item.name.trim()) ?? item.name,
    description: translations.get(item.description?.trim() ?? "") ?? item.description,
  }));
}
