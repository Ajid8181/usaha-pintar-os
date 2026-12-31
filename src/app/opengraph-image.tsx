import { ImageResponse } from "next/og";

export const alt = "Usaha Pintar OS, aplikasi kasir UMKM dan stok kedai kopi";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          backgroundColor: "#F2F6F4",
          color: "#142033",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "72px 84px",
          fontFamily: "system-ui, sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "10px",
            backgroundColor: "#047857",
            display: "flex",
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "60%",
            gap: "22px",
          }}
        >
          <div
            style={{
              fontSize: "24px",
              fontWeight: 700,
              color: "#047857",
              display: "flex",
            }}
          >
            Usaha Pintar OS
          </div>
          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              color: "#142033",
              display: "flex",
            }}
          >
            Tahu untung bersih usahamu tiap hari
          </div>
          <div
            style={{
              fontSize: "24px",
              lineHeight: 1.45,
              color: "#475569",
              display: "flex",
            }}
          >
            Aplikasi kasir UMKM dan stok kedai kopi langsung dari HP
          </div>
        </div>

        {/* Mini thermal receipt card built in JSX */}
        <div
          style={{
            width: "360px",
            backgroundColor: "#FFFFFF",
            border: "1px solid rgba(20, 32, 51, 0.14)",
            padding: "32px 28px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
            boxShadow: "0 20px 44px -20px rgba(20, 32, 51, 0.28)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: "16px",
              color: "#475569",
            }}
          >
            <span>Kedai Kopi Nusantara</span>
            <span>58mm</span>
          </div>
          <div
            style={{
              height: "1px",
              borderTop: "2px dashed rgba(20, 32, 51, 0.22)",
              display: "flex",
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "20px" }}>
            <span style={{ color: "#475569" }}>Penjualan</span>
            <span style={{ fontWeight: 600 }}>Rp1.250.000</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "20px" }}>
            <span style={{ color: "#475569" }}>Modal bahan</span>
            <span style={{ fontWeight: 600 }}>Rp480.000</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "20px" }}>
            <span style={{ color: "#475569" }}>Operasional</span>
            <span style={{ fontWeight: 600 }}>Rp210.000</span>
          </div>
          <div
            style={{
              height: "1px",
              borderTop: "2px dashed rgba(20, 32, 51, 0.22)",
              display: "flex",
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "24px" }}>
            <span style={{ fontWeight: 700, color: "#047857" }}>Untung bersih</span>
            <span style={{ fontWeight: 800, color: "#047857" }}>Rp560.000</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
