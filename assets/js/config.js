/* ------------------------------------------------------------------
   Portfolio settings. Edit this file, not the page, for things that change.
   No secrets belong here: this file is public. The GitHub data uses
   unauthenticated public endpoints, so no API key is needed.
------------------------------------------------------------------- */
window.PORTFOLIO = {
  name: "Laxmi Randive",
  location: "Pune, India",
  timeZone: "Asia/Kolkata",
  timeZoneLabel: "IST",

  /* Availability pill in the hero. status: "open" | "limited" | "closed" */
  availability: {
    status: "open",
    label: "Open to Python Developer roles"
  },

  github: {
    username: "LaxmiR2503",
    repoCount: 6,          // how many latest repositories to show
    cacheMinutes: 30,      // API responses are cached in the browser this long
    contributionsCacheMinutes: 360
  },

  contact: {
    email: "randivelaxmi581@gmail.com",
    linkedin: "https://www.linkedin.com/in/laxmi-randive",
    /* Optional. Create a free form at formspree.io and paste its URL here,
       for example "https://formspree.io/f/xxxxxxxx". While this is empty,
       the form opens the visitor's email app with the message filled in. */
    formEndpoint: ""
  }
};
