// This is a special layout that overrides the root layout for the print route.
// It ensures that the print page doesn't have the main app's sidebar or navigation.

export default function PrintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {children}
      </body>
    </html>
  );
}
