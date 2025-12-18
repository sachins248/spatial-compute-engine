import "./globals.css";

export const metadata = {
    title: "GPU Semantic Discovery",
    description: "WebGPU-accelerated semantic node visualization",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body style={{ margin: 0, overflow: 'hidden', background: '#050505' }}>
                {children}
            </body>
        </html>
    );
}
