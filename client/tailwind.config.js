/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#e8f4fc',
          100: '#c5e3f6',
          200: '#8ec8ed',
          300: '#5baee4',
          400: '#3b9bd5',  // logo sky blue
          500: '#2a85ba',
          600: '#1a6a99',
          700: '#1a2d70',  // logo dark navy (primary)
          800: '#142358',
          900: '#0d1a4f',  // deep navy (footer / hero bg)
        },
        sky: {
          brand: '#3b9bd5',
        },
      },
      fontFamily: {
        heading: ['Poppins', 'sans-serif'],
        body:    ['Inter',   'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.5s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
      },
    },
  },
  plugins: [],
};
