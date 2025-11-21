/** @type {import('tailwindcss').Config} */
module.exports = {
	darkMode: ['class'],
	content: [
		'./pages/**/*.{ts,tsx}',
		'./components/**/*.{ts,tsx}',
		'./app/**/*.{ts,tsx}',
		'./src/**/*.{ts,tsx}',
	],
	theme: {
		container: {
			center: true,
			padding: '32px',
			screens: {
				'sm': '640px',
				'md': '768px',
				'lg': '1024px',
				'xl': '1200px',
				'2xl': '1400px',
			},
		},
		extend: {
			colors: {
				primary: {
					50: '#E6F0FF',
					100: '#CCE0FF',
					500: '#0066FF',
					600: '#0052CC',
					900: '#003D99',
				},
				neutral: {
					50: '#FAFAFA',
					100: '#F5F5F5',
					200: '#E5E5E5',
					500: '#A3A3A3',
					700: '#404040',
					900: '#171717',
				},
				bg: {
					page: '#FAFAFA',
					surface: '#FFFFFF',
				},
				success: {
					500: '#10B981',
					700: '#047857',
				},
				warning: {
					500: '#F59E0B',
					700: '#B45309',
				},
				error: {
					500: '#EF4444',
					700: '#B91C1C',
				},
				info: {
					500: '#3B82F6',
				},
				rtl: {
					blue: {
						50: '#EBF4FF',
						100: '#BEE3F8',
						500: '#3182CE',
						600: '#2B77CB',
					},
					green: {
						50: '#F0FFF4',
						100: '#C6F6D5',
						500: '#38A169',
						600: '#2F855A',
					},
					purple: {
						50: '#FAF5FF',
						100: '#E9D8FD',
						500: '#805AD5',
						600: '#6B46C1',
					},
				},
			},
			fontFamily: {
				primary: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
				arabic: ['Cairo', 'Tajawal', 'Amiri', 'sans-serif'],
				hebrew: ['Rubik', 'Heebo', 'Assistant', 'sans-serif'],
				persian: ['Vazirmatn', 'IRANSans', 'Tahoma', 'sans-serif'],
				mono: ['Roboto Mono', 'Courier New', 'monospace'],
				'font-cairo': ['Cairo', 'Tajawal', 'Amiri', 'sans-serif'],
				'font-rubik': ['Rubik', 'Heebo', 'Assistant', 'sans-serif'],
				'font-vazirmatn': ['Vazirmatn', 'IRANSans', 'Tahoma', 'sans-serif'],
				'font-inter': ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
			},
			fontSize: {
				'xs': '12px',
				'sm': '14px',
				'base': '16px',
				'xl': '20px',
				'2xl': '24px',
				'3xl': '36px',
				'4xl': '48px',
				'5xl': '64px',
			},
			spacing: {
				'2': '8px',
				'3': '12px',
				'4': '16px',
				'6': '24px',
				'8': '32px',
				'12': '48px',
				'16': '64px',
				'24': '96px',
				'32': '128px',
				'rtl-4': '1rem',
				'rtl-6': '1.5rem',
				'rtl-8': '2rem',
				'rtl-12': '3rem',
			},
			borderRadius: {
				'sm': '8px',
				'base': '12px',
				'lg': '16px',
				'xl': '24px',
				'full': '9999px',
			},
			boxShadow: {
				'sm': '0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px rgba(0, 0, 0, 0.06)',
				'card': '0 4px 6px rgba(0, 0, 0, 0.07), 0 2px 4px rgba(0, 0, 0, 0.06)',
				'card-hover': '0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)',
				'modal': '0 20px 25px rgba(0, 0, 0, 0.1), 0 10px 10px rgba(0, 0, 0, 0.04)',
				'rtl-sm': '-1px 2px 3px rgba(0, 0, 0, 0.1)',
				'rtl-card': '-4px 6px 7px rgba(0, 0, 0, 0.07), -2px 4px 6px rgba(0, 0, 0, 0.06)',
			},
			transitionDuration: {
				'fast': '200ms',
				'base': '250ms',
				'slow': '300ms',
			},
			transitionTimingFunction: {
				'ease-out': 'cubic-bezier(0, 0, 0.2, 1)',
				'ease-in-out': 'cubic-bezier(0.4, 0, 0.2, 1)',
			},
			keyframes: {
				'modal-in': {
					from: { opacity: '0', transform: 'scale(0.95)' },
					to: { opacity: '1', transform: 'scale(1)' },
				},
				'slide-in-rtl': {
					from: { transform: 'translateX(-100%)', opacity: '0' },
					to: { transform: 'translateX(0)', opacity: '1' },
				},
				'slide-in-ltr': {
					from: { transform: 'translateX(100%)', opacity: '0' },
					to: { transform: 'translateX(0)', opacity: '1' },
				},
				'fade-in': {
					from: { opacity: '0' },
					to: { opacity: '1' },
				},
			},
			animation: {
				'modal-in': 'modal-in 300ms ease-out',
				'slide-in-rtl': 'slide-in-rtl 0.3s ease-out',
				'slide-in-ltr': 'slide-in-ltr 0.3s ease-out',
				'fade-in': 'fade-in 0.2s ease-out',
			},
			// Variables CSS personalizadas para RTL
			// Se definirán en el CSS global
		},
	},
	plugins: [
		require('tailwindcss-animate'),
		require('tailwindcss-rtl'),
		// Plugin personalizado para utilidades RTL
		function({ addUtilities, theme }) {
			const newUtilities = {
				'.rtl-text': {
					direction: 'rtl',
					unicodeBidi: 'isolate',
				},
				'.ltr-text': {
					direction: 'ltr',
					unicodeBidi: 'isolate',
				},
				'.auto-direction': {
					direction: 'auto',
					unicodeBidi: 'plaintext',
				},
				'.mixed-text': {
					unicodeBidi: 'embed',
				},
				'.mixed-text-rtl': {
					unicodeBidi: 'embed',
					direction: 'rtl',
				},
				'.mixed-text-ltr': {
					unicodeBidi: 'embed',
					direction: 'ltr',
				},
				// Clases de espaciado direccional
				'.ms-auto': {
					marginInlineStart: 'auto',
				},
				'.me-auto': {
					marginInlineEnd: 'auto',
				},
				'.ps-auto': {
					paddingInlineStart: 'auto',
				},
				'.pe-auto': {
					paddingInlineEnd: 'auto',
				},
				// Clases de borde direccional
				'.border-start': {
					borderInlineStart: '1px solid #e5e7eb',
				},
				'.border-end': {
					borderInlineEnd: '1px solid #e5e7eb',
				},
				// Posicionamiento direccional
				'.absolute-start': {
					insetInlineStart: '0',
				},
				'.absolute-end': {
					insetInlineEnd: '0',
				},
				// Clases de fuente RTL
				'.font-with-ligatures': {
					fontVariantLigatures: 'normal',
					fontFeatureSettings: "'liga' 1, 'calt' 1",
				},
				// Estados de carga
				'.loading-rtl': {
					animation: 'spin 1s linear infinite',
				},
				// Debugging
				'.debug-rtl *': {
					outline: '1px solid red',
				},
				'.debug-rtl.rtl *': {
					outline: '1px solid blue',
				},
			};

			addUtilities(newUtilities);
		},
		// Plugin para utilidades de flexbox direccional
		function({ addUtilities, theme }) {
			const flexUtilities = {
				'.flex-rtl': {
					flexDirection: 'row-reverse',
				},
				'.flex-ltr': {
					flexDirection: 'row',
				},
				'.justify-start-rtl': {
					justifyContent: 'flex-end',
				},
				'.justify-end-rtl': {
					justifyContent: 'flex-start',
				},
				'.items-start-rtl': {
					alignItems: 'flex-end',
				},
				'.items-end-rtl': {
					alignItems: 'flex-start',
				},
			};

			addUtilities(flexUtilities);
		},
		// Plugin para utilidades de scrollbar RTL
		function({ addUtilities, theme }) {
			const scrollbarUtilities = {
				'.scrollbar-rtl': {
					'&::-webkit-scrollbar': {
						width: '8px',
						height: '8px',
					},
					'&::-webkit-scrollbar-track': {
						background: '#f1f1f1',
						borderRadius: '4px',
					},
					'&::-webkit-scrollbar-thumb': {
						background: '#c1c1c1',
						borderRadius: '4px',
					},
					'&::-webkit-scrollbar-thumb:hover': {
						background: '#a8a8a8',
					},
				},
			};

			addUtilities(scrollbarUtilities);
		},
	],
	// Configuración adicional para archivos CSS RTL
	// Se cargará automáticamente con tailwindcss-rtl
};