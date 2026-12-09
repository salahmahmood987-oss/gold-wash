import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, MapPin, Navigation } from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface AddressParts {
  streetName: string;
  buildingNumber: string;
  floorNumber: string;
  apartmentNumber: string;
  landmark: string;
  parkingNotes: string;
}

interface LocationStep2Props {
  carLabel?: string;
  initialMapOpen?: boolean;
  /** مسودة حقول العنوان — عشان ترجع زي ما كانت لو العميل رجع للخطوة 1 ورجع تاني. */
  initialAddress?: AddressParts;
  onAddressChange?: (parts: AddressParts) => void;
  /** Location-set state is owned by the container (GPS and map picks both report here). */
  locationSet?: boolean;
  gpsBusy?: boolean;
  lat?: number | null;
  lng?: number | null;
  onGpsClick?: () => void;
  onLocationChange?: (lat: number, lng: number) => void;
  onSaveLocation?: (parts: AddressParts) => void;
  onBackToStep1?: () => void;
}

export default function LocationStep2Screen({
  carLabel = 'لانوس 2009 — ا ف ن',
  initialMapOpen = false,
  initialAddress,
  onAddressChange = () => {},
  locationSet = false,
  gpsBusy = false,
  lat = null,
  lng = null,
  onGpsClick = () => {},
  onLocationChange = () => {},
  onSaveLocation = () => {},
  onBackToStep1 = () => {},
}: LocationStep2Props) {
  const [mapOpen, setMapOpen] = useState(initialMapOpen);

  const [streetName, setStreetName] = useState(initialAddress?.streetName ?? '');
  const [buildingNumber, setBuildingNumber] = useState(initialAddress?.buildingNumber ?? '');
  const [floorNumber, setFloorNumber] = useState(initialAddress?.floorNumber ?? '');
  const [apartmentNumber, setApartmentNumber] = useState(initialAddress?.apartmentNumber ?? '');
  const [landmark, setLandmark] = useState(initialAddress?.landmark ?? '');
  const [parkingNotes, setParkingNotes] = useState(initialAddress?.parkingNotes ?? '');

  // بلّغ الحاوية بأي تغيير في حقول العنوان عشان المسودة تتحفظ لو رجع للخطوة 1.
  useEffect(() => {
    onAddressChange({
      streetName,
      buildingNumber,
      floorNumber,
      apartmentNumber,
      landmark,
      parkingNotes,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [streetName, buildingNumber, floorNumber, apartmentNumber, landmark, parkingNotes]);

  // خريطة Leaflet الحقيقية لاختيار الموقع — الضغط على نقطة يحددها (من غير أي أرقام ظاهرة).
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  const pinIcon = () =>
    L.divIcon({
      className: 'gw-map-pin',
      html: '<span></span>',
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });

  const placeMarker = (map: L.Map, point: L.LatLngExpression) => {
    if (markerRef.current) {
      markerRef.current.setLatLng(point);
    } else {
      markerRef.current = L.marker(point, { icon: pinIcon() }).addTo(map);
    }
  };

  useEffect(() => {
    if (!mapOpen || !mapElRef.current || leafletMapRef.current) return;
    const center: L.LatLngExpression =
      lat !== null && lng !== null ? [lat, lng] : [27.1809, 31.1837]; // أسيوط افتراضياً
    const map = L.map(mapElRef.current).setView(center, 13);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap',
    }).addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => {
      onLocationChange(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      placeMarker(map, e.latlng);
    });
    if (lat !== null && lng !== null) placeMarker(map, [lat, lng]);
    leafletMapRef.current = map;
    // الحاوية كانت مخفية لحظة الإنشاء — إعادة حساب المقاس بعد الظهور.
    setTimeout(() => map.invalidateSize(), 60);
    return () => {
      map.remove();
      leafletMapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapOpen]);

  // GPS حدد موقعاً والخريطة مفتوحة — حرّك الدبوس للنقطة الجديدة.
  useEffect(() => {
    if (leafletMapRef.current && lat !== null && lng !== null) {
      placeMarker(leafletMapRef.current, [lat, lng]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!locationSet) return;
    onSaveLocation({
      streetName: streetName.trim(),
      buildingNumber: buildingNumber.trim(),
      floorNumber: floorNumber.trim(),
      apartmentNumber: apartmentNumber.trim(),
      landmark: landmark.trim(),
      parkingNotes: parkingNotes.trim(),
    });
  };

  return (
    <div
      dir="rtl"
      className="w-full max-w-[390px] flex flex-col gap-3"
      style={{ fontFamily: "'Cairo', 'Tajawal', sans-serif" }}
    >
      <section className="rounded-[16px] bg-gradient-to-b from-[#1C1C22] via-[#141418] to-[#111115] border border-[rgba(212,175,55,0.32)] p-4 shadow-[0_14px_28px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(245,215,127,0.22)]">
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[rgba(212,175,55,0.18)]">
          <div>
            <h1 className="text-[20px] font-black text-[#D4AF37] flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              <span>موقع الركنة</span>
            </h1>
            <p className="text-[13px] font-normal text-[#B5AE9A] mt-0.5">{carLabel}</p>
          </div>
          <span className="rounded-[12px] px-2.5 py-1 text-[12px] font-bold text-[#0B0B0D] bg-[#D4AF37]">
            الخطوة 2 من 2
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {/* زرار GPS الأساسي + اختيار الخريطة الثانوي */}
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.25)] p-3 flex flex-col gap-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <button
              type="button"
              onClick={onGpsClick}
              disabled={gpsBusy}
              className={`w-full rounded-[12px] py-3.5 px-4 text-[16px] font-black border transition-all inline-flex items-center justify-center gap-2 cursor-pointer ${
                locationSet
                  ? 'bg-[#22C55E]/20 text-[#22C55E] border-[#22C55E] shadow-[0_5px_0_#115E2B,0_10px_20px_rgba(0,0,0,0.75)] active:translate-y-[4px]'
                  : 'text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10]'
              }`}
            >
              {locationSet ? (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>تم تحديد موقعك ✓</span>
                </>
              ) : (
                <>
                  <Navigation className="w-5 h-5" />
                  <span>📍 تحديد موقعي الآن</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMapOpen((prev) => !prev)}
              className="self-center rounded-[12px] py-1.5 px-3 text-[13px] font-bold text-[#F5D77F] bg-[#141418] border border-[rgba(212,175,55,0.28)] shadow-[0_3px_0_#070709] active:translate-y-[2px] transition-all inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>{mapOpen ? 'إخفاء الخريطة' : '🗺️ اختر من الخريطة'}</span>
            </button>

            {mapOpen && (
              <div className="rounded-[12px] overflow-hidden border border-[rgba(212,175,55,0.35)] bg-[#141418] flex flex-col">
                <div
                  ref={mapElRef}
                  className="h-48 w-full"
                  style={{ zIndex: 0 }}
                  aria-label="خريطة أسيوط — اضغط لاختيار نقطة الركنة"
                />
                <div className="px-3 py-2 text-[12px] font-bold text-[#B5AE9A] bg-[#141418] border-t border-[rgba(212,175,55,0.2)] flex items-center justify-between">
                  <span>اضغط على الخريطة لاختيار النقطة</span>
                  {locationSet && <span className="text-[#22C55E]">تم تحديد موقعك ✓</span>}
                </div>
              </div>
            )}
          </div>

          {/* حقول العنوان المكتوبة */}
          <div className="rounded-[16px] bg-[#1C1C22] border border-[rgba(212,175,55,0.22)] p-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">اسم الشارع</span>
                <input
                  type="text"
                  value={streetName}
                  onChange={(e) => setStreetName(e.target.value)}
                  placeholder="مثال: مصطفى"
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">رقم العمارة</span>
                <input
                  type="text"
                  value={buildingNumber}
                  onChange={(e) => setBuildingNumber(e.target.value)}
                  placeholder="مثال: ١"
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">الدور</span>
                <input
                  type="text"
                  value={floorNumber}
                  onChange={(e) => setFloorNumber(e.target.value)}
                  placeholder="مثال: ٢"
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] font-bold text-[#F7F4EB]">رقم الشقة</span>
                <input
                  type="text"
                  value={apartmentNumber}
                  onChange={(e) => setApartmentNumber(e.target.value)}
                  placeholder="مثال: ٥"
                  className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">علامة مميزة</span>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="مثال: بجوار الصيدلية"
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-bold text-[#F7F4EB]">ملاحظات الركنة</span>
              <input
                type="text"
                value={parkingNotes}
                onChange={(e) => setParkingNotes(e.target.value)}
                placeholder="مثال: العربية واقفة في الجراج"
                className="w-full rounded-[12px] bg-[#0B0B0D] text-[#F7F4EB] placeholder-[#B5AE9A]/60 text-[16px] font-bold px-3.5 py-2 border border-[rgba(212,175,55,0.32)] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)] focus:outline-none focus:border-[#D4AF37]"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={!locationSet}
            className="mt-1 w-full rounded-[12px] py-3 px-4 text-[16px] font-black text-[#0B0B0D] bg-gradient-to-b from-[#F5D77F] via-[#D4AF37] to-[#C9A227] border border-[#F5D77F]/60 shadow-[0_5px_0_#7A5E10,0_10px_20px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.55)] active:translate-y-[4px] active:bg-gradient-to-b active:from-[#C9A227] active:to-[#9E7C16] active:shadow-[0_1px_0_#7A5E10] disabled:opacity-45 disabled:cursor-not-allowed disabled:shadow-none disabled:active:translate-y-0 transition-all cursor-pointer"
          >
            حفظ الموقع
          </button>

          <button
            type="button"
            onClick={onBackToStep1}
            className="w-full rounded-[12px] py-2.5 px-4 text-[13px] font-bold text-[#F7F4EB] bg-gradient-to-b from-[#1C1C22] to-[#141418] border border-[rgba(212,175,55,0.32)] shadow-[0_4px_0_#070709,0_6px_14px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] active:translate-y-[3px] active:bg-[#141418] active:shadow-[0_1px_0_#070709] transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            <span>رجوع لبيانات العربية</span>
          </button>
        </form>
      </section>
    </div>
  );
}
