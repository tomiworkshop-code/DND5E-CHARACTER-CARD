// Plush palette for Tailwind CDN: warm felt tones replace stock saturated colours
window.tailwind = window.tailwind || {};
(function () {
  const ramp = (a) => ({ 50: a[0], 100: a[1], 200: a[2], 300: a[3], 400: a[4], 500: a[5], 600: a[6], 700: a[7], 800: a[8], 900: a[9] });
  const gray = ramp(['#faf5ec', '#f2e9da', '#e6d8c3', '#d3c0a6', '#ab9781', '#8a7666', '#6d5b4f', '#574840', '#44372f', '#33281f']);
  const plum = ramp(['#f6f1f8', '#ece2f1', '#dac8e4', '#c0a5d0', '#a283b7', '#87679e', '#6f5287', '#5b436f', '#4a385a', '#3c2f49']);
  const sage = ramp(['#f2f6ee', '#e3ecdb', '#c9d8bc', '#a9c09a', '#8aa77b', '#6f8c61', '#5a744f', '#485d40', '#3a4b34', '#2e3c2a']);
  const rose = ramp(['#fbf1ef', '#f6e0dc', '#ecc3bc', '#dc9d95', '#c98f8f', '#b06b6b', '#9a5656', '#7f4545', '#663838', '#512d2d']);
  const brass = ramp(['#fbf5e8', '#f5e8cb', '#ebd39b', '#dfbb6f', '#d0a256', '#b08d57', '#93703f', '#775933', '#5f472a', '#4b3822']);
  const teal = ramp(['#eff6f5', '#dcebe8', '#bcd8d3', '#97c0b9', '#76a79f', '#5e8a83', '#4b726c', '#3e5d58', '#334b47', '#293d3a']);
  tailwind.config = {
    theme: {
      extend: {
        colors: {
          white: '#fffaf1', gray, slate: gray, zinc: gray, stone: gray, neutral: gray,
          blue: plum, indigo: plum, violet: plum, purple: plum, sky: teal, cyan: teal, teal,
          green: sage, emerald: sage, lime: sage, red: rose, rose, pink: rose,
          amber: brass, yellow: brass, orange: brass
        },
        fontFamily: {
          sans: ['"Zen Maru Gothic"', '"M PLUS Rounded 1c"', '"PingFang TC"', '"Noto Sans TC"', 'system-ui', 'sans-serif']
        }
      }
    }
  };
})();
