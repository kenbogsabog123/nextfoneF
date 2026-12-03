/* Store settings. Edit values here instead of inside the views. */
window.NF = window.NF || { views: {} };

NF.config = {
  currency: "PHP",
  locale: "en-PH",
  shippingFee: 150,
  freeShippingFrom: 15000,
  vouchers: { NEXT10: 0.10 },
  testCard: "4242424242424242",
  grades: {
    "Excellent": "Looks almost new. No visible marks at arm's length.",
    "Good": "Light scratches from normal use. Screen has no cracks.",
    "Fair": "Noticeable scratches or small dents. Fully working."
  },
  // Product photos. Example: src: "assets/phones/iphone-11.jpg", credit: "Author name, CC BY-SA 4.0"
  // An empty src shows the built-in drawing instead.
  photos: {
    p1: { src: "", credit: "" }, // iPhone 11
    p2: { src: "", credit: "" }, // iPhone 12
    p3: { src: "", credit: "" }, // iPhone 13
    p4: { src: "", credit: "" }, // iPhone SE (2020)
    p5: { src: "", credit: "" }, // Galaxy S21
    p6: { src: "", credit: "" }, // Galaxy S22
    p7: { src: "", credit: "" }, // Galaxy A54
    p8: { src: "", credit: "" }, // Pixel 6a
    p9: { src: "", credit: "" }, // Pixel 7
    p10: { src: "", credit: "" }, // Redmi Note 12
    p11: { src: "", credit: "" }, // Xiaomi 12
    p12: { src: "", credit: "" } // OnePlus 9
  },
  // Replace with your group's details. Put photos in /assets, e.g. "assets/ana.jpg".
  developers: [
    { name: "Developer 1 name", role: "Role", bio: "Short description about this developer.", photo: "" },
    { name: "Developer 2 name", role: "Role", bio: "Short description about this developer.", photo: "" },
    { name: "Developer 3 name", role: "Role", bio: "Short description about this developer.", photo: "" }
  ]
};
