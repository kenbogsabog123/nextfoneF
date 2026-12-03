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
    p1: { src: "assets/phones/IP11.jpg", credit: "" }, // iPhone 11
    p2: { src: "assets/phones/IP12.jpg", credit: "" }, // iPhone 12
    p3: { src: "assets/phones/IP13.jpg", credit: "" }, // iPhone 13
    p4: { src: "assets/phones/IPSE.jpg", credit: "" }, // iPhone SE (2020)
    p5: { src: "assets/phones/GS21.jpg", credit: "" }, // Galaxy S21
    p6: { src: "assets/phones/GS22.jpg", credit: "" }, // Galaxy S22
    p7: { src: "assets/phones/GS23.jpg", credit: "" }, // Galaxy A54
    p8: { src: "assets/phones/P1.jpg", credit: "" }, // Pixel 6a
    p9: { src: "assets/phones/P7.jpg", credit: "" }, // Pixel 7
    p10: { src: "assets/phones/RN12.jpg", credit: "" }, // Redmi Note 12
    p11: { src: "assets/phones/X12.jpg", credit: "" }, // Xiaomi 12
    p12: { src: "assets/phones/ACE9.jpg", credit: "" } // OnePlus 9
  },
  // Replace with your group's details. Put photos in /assets, e.g. "assets/ana.jpg".
  developers: [
    { name: "Layson, Ken", role: "Lead/Front End Dev", bio: "20 years old, just an ordinary working student currently a 2nd year IT Student.", photo: "assets/ken.jpg" },
    { name: "Jaybee C. Gabute", role: "Back End Dev", bio: "19 year old who lives in Mabalacat City Pampanga and studies at Mabalacat City College.", photo: "assets/jaybee.jpg" },
    { name: "Alyanna Noreen G. Lampitoc", role: "Concept Artist/Front End Dev", bio: "19 years old, Second year IT student studying at Mabalacat City College", photo: "assets/alan.jpg" }
  ]
};

