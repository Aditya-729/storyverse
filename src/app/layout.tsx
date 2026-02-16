import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'StoryVerse - AI Story to Video Generator',
  description: 'Generate complete video stories from topics using AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
