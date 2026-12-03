/* Starting inventory (sample prices). The admin page edits a saved copy. */
NF.seedProducts = (() => {
  const rows = [
    // id, brand, model, storage, grade, price, original, stock, battery %, colour
    ["p1", "Apple", "iPhone 11", 64, "Good", 10990, 14990, 6, 84, "#7c6fb0"],
    ["p2", "Apple", "iPhone 12", 128, "Excellent", 17490, 22990, 4, 89, "#2f5d8a"],
    ["p3", "Apple", "iPhone 13", 128, "Excellent", 23990, 29990, 5, 91, "#b84a62"],
    ["p4", "Apple", "iPhone SE (2020)", 64, "Fair", 6490, 9990, 3, 80, "#3b3f46"],
    ["p5", "Samsung", "Galaxy S21", 128, "Good", 13990, 19990, 5, 86, "#6d5bd0"],
    ["p6", "Samsung", "Galaxy S22", 256, "Excellent", 19990, 27990, 2, 92, "#2e7d5b"],
    ["p7", "Samsung", "Galaxy A54", 128, "Excellent", 11990, 16990, 8, 95, "#8aa83a"],
    ["p8", "Google", "Pixel 6a", 128, "Good", 9990, 14490, 4, 87, "#5b8c85"],
    ["p9", "Google", "Pixel 7", 128, "Good", 15990, 21990, 3, 88, "#c98b3c"],
    ["p10", "Xiaomi", "Redmi Note 12", 128, "Fair", 5490, 8990, 7, 85, "#3d7fc4"],
    ["p11", "Xiaomi", "Xiaomi 12", 256, "Good", 14490, 20990, 0, 86, "#555e6e"],
    ["p12", "OnePlus", "OnePlus 9", 128, "Fair", 10490, 15990, 2, 82, "#a8483b"]
  ];
  const keys = ["id", "brand", "model", "storage", "grade", "price", "original", "stock", "battery", "color"];
  return rows.map(row => Object.fromEntries(keys.map((key, i) => [key, row[i]])));
})();
