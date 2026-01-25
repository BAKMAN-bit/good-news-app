import './globals.css'

export const metadata = {
  title: 'GOOD NEWS – Eine gute Nachricht pro Tag',
  description: 'Jeden Tag eine positive, seriöse Nachricht. Kein Feed, kein Scroll, keine Ablenkung.',
  manifest: '/manifest.json',
  themeColor: '#F7F5F2',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
}

export default function RootLayout({ children }) {
  return (
    <html lang="de">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-good-light text-good-dark min-h-screen">
        {children}
      </body>
    </html>
  )
}
