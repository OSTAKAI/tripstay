import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Hotel,
  Utensils,
  Plus,
  Search,
  MapPin,
  Phone,
  Trash2,
  Wifi,
  ChefHat,
  Moon,
  Star,
  Clock,
  X,
  Check,
  Navigation,
  Building2,
  Coffee,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  RefreshCw,
  Map,
} from 'lucide-react';

const SUPABASE_URL = 'https://jpcdetvtgvsfbcgzblfg.supabase.co';
const SUPABASE_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpwY2RldHZ0Z3ZzZmJjZ3pibGZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQxODYzNzYsImV4cCI6MjA4OTc2MjM3Nn0.1of9qXwZOu5WmFQC5f0hQfP9Gj8sLbvy5y67_b6rK6A';

const headers = {
  'Content-Type': 'application/json',
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  Prefer: 'return=representation',
};

async function sbFetch(table, options = {}) {
  const { method = 'GET', body, query = '' } = options;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}${query}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }
  if (method === 'DELETE') return true;
  return res.json();
}

// Nominatim (OpenStreetMap) — безкоштовно, без API ключів
async function nominatimSearch(query, type = 'city') {
  if (!query || query.length < 2) return [];
  try {
    const q = encodeURIComponent(query + ', Україна');
    const url = `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=6&countrycodes=ua&addressdetails=1&accept-language=uk`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'TripStayApp/1.0' },
    });
    const data = await res.json();
    if (type === 'city') {
      const cities = data
        .map(
          (d) =>
            d.address?.city ||
            d.address?.town ||
            d.address?.village ||
            d.address?.municipality
        )
        .filter((v, i, arr) => v && arr.indexOf(v) === i);
      return cities.slice(0, 5);
    } else {
      const streets = data
        .map((d) =>
          d.address?.road
            ? `${d.address.road}${
                d.address?.house_number ? ', ' + d.address.house_number : ''
              }`
            : null
        )
        .filter((v, i, arr) => v && arr.indexOf(v) === i);
      return streets.slice(0, 5);
    }
  } catch {
    return [];
  }
}

async function geocodeAddress(address, city) {
  try {
    const q = encodeURIComponent(`${address}, ${city}, Україна`);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1&countrycodes=ua`,
      {
        headers: { 'User-Agent': 'TripStayApp/1.0', 'Accept-Language': 'uk' },
      }
    );
    const data = await res.json();
    if (data.length > 0)
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
  } catch {}
  return null;
}

const STAY_TAGS = [
  'Дешево',
  'Надійний',
  'Хороший Wi-Fi',
  'Тихо',
  'Чистий',
  'Зручне розташування',
];
const EAT_TAGS = [
  'Дешево',
  'Швидко',
  'Смачно',
  'Бізнес-ланч',
  'Велика порція',
  'Веганське',
];
const INPUT_BASE =
  'w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-white text-sm placeholder-slate-600 focus:outline-none';

// ─── Autocomplete Input ──────────────────────────────────────────────
function AutocompleteInput({
  value,
  onChange,
  placeholder,
  searchFn,
  accent = 'indigo',
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target))
        setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const handleChange = (val) => {
    onChange(val);
    clearTimeout(timerRef.current);
    if (val.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    setBusy(true);
    timerRef.current = setTimeout(async () => {
      const res = await searchFn(val);
      setSuggestions(res);
      setOpen(res.length > 0);
      setBusy(false);
    }, 400);
  };

  const focusBorder =
    accent === 'amber' ? 'focus:border-amber-500' : 'focus:border-indigo-500';
  const dotColor = accent === 'amber' ? 'text-amber-400' : 'text-indigo-400';

  return (
    <div ref={wrapRef} className="relative">
      <div className="relative">
        <input
          className={`${INPUT_BASE} ${focusBorder} pr-8`}
          placeholder={placeholder}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          autoComplete="off"
        />
        {busy && (
          <Loader2
            size={12}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 animate-spin"
          />
        )}
      </div>
      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-600/70 rounded-xl shadow-2xl overflow-hidden">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onMouseDown={() => {
                onChange(s);
                setSuggestions([]);
                setOpen(false);
              }}
              className={`w-full text-left px-3 py-2.5 text-sm text-white hover:bg-slate-700 flex items-center gap-2 transition-colors ${
                i > 0 ? 'border-t border-slate-700/40' : ''
              }`}
            >
              <MapPin size={11} className={dotColor} />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Leaflet Map (OpenStreetMap) ──────────────────────────────────────
function LeafletMap({ stays }) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);
  const markersRef = useRef([]);
  const [ready, setReady] = useState(!!window.L);
  const [geocoding, setGeocoding] = useState(false);
  const [points, setPoints] = useState([]);

  useEffect(() => {
    if (window.L) {
      setReady(true);
      return;
    }
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href =
      'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
    document.head.appendChild(css);
    const js = document.createElement('script');
    js.src =
      'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    js.onload = () => setReady(true);
    document.head.appendChild(js);
  }, []);

  // Geocode stays
  useEffect(() => {
    if (!stays.length) {
      setPoints([]);
      return;
    }
    setGeocoding(true);
    (async () => {
      const results = await Promise.all(
        stays.map(async (s) => {
          if (!s.address && !s.city) return null;
          // Try to extract coords from maps_link
          const m = s.maps_link?.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
          if (m) return { ...s, lat: parseFloat(m[1]), lon: parseFloat(m[2]) };
          if (s.address && s.city) {
            const geo = await geocodeAddress(s.address, s.city);
            return geo ? { ...s, ...geo } : null;
          }
          return null;
        })
      );
      setPoints(results.filter(Boolean));
      setGeocoding(false);
    })();
  }, [stays]);

  // Init map
  useEffect(() => {
    if (!ready || !mapRef.current || instanceRef.current) return;
    const L = window.L;
    const map = L.map(mapRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);
    map.setView([49.0, 31.5], 6);
    instanceRef.current = map;
  }, [ready]);

  // Update markers
  useEffect(() => {
    if (!ready || !instanceRef.current) return;
    const L = window.L;
    const map = instanceRef.current;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    if (!points.length) return;

    const bounds = [];
    points.forEach((p) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="background:#6366f1;border:2px solid #a5b4fc;border-radius:50% 50% 50% 0;transform:rotate(-45deg);width:30px;height:30px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(99,102,241,.5)"><span style="transform:rotate(45deg);font-size:14px">🏠</span></div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -32],
      });
      const marker = L.marker([p.lat, p.lon], { icon }).addTo(map)
        .bindPopup(`<div style="font-family:system-ui;min-width:150px;padding:2px 0">
          <strong style="font-size:13px;color:#1e293b">${p.name}</strong><br>
          <span style="font-size:11px;color:#64748b">${p.city}${
        p.address ? ', ' + p.address : ''
      }</span><br>
          <span style="font-size:13px;color:#6366f1;font-weight:700">${
            p.price || 0
          }₴/ніч</span>
          ${
            p.maps_link
              ? `<br><a href="${p.maps_link}" target="_blank" style="font-size:11px;color:#6366f1">📍 Відкрити Maps</a>`
              : ''
          }
        </div>`);
      markersRef.current.push(marker);
      bounds.push([p.lat, p.lon]);
    });

    if (bounds.length === 1) map.setView(bounds[0], 14);
    else if (bounds.length > 1)
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
  }, [ready, points]);

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700/50 mb-5">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800/70 border-b border-slate-700/50">
        <div className="flex items-center gap-2">
          <Map size={13} className="text-indigo-400" />
          <span className="text-xs font-semibold text-slate-300">
            Карта помешкань
          </span>
          {points.length > 0 && (
            <span className="text-xs text-slate-500">
              · {points.length} позначено
            </span>
          )}
        </div>
        {geocoding && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Loader2 size={11} className="animate-spin" /> геокодування...
          </div>
        )}
      </div>
      <div ref={mapRef} style={{ height: 300, background: '#0f172a' }}>
        {!ready && (
          <div className="w-full h-full flex items-center justify-center gap-2">
            <Loader2 size={20} className="animate-spin text-indigo-400" />
            <span className="text-slate-500 text-sm">
              Завантаження карти...
            </span>
          </div>
        )}
      </div>
      {ready && points.length === 0 && !geocoding && (
        <div className="px-4 py-2 bg-slate-800/40 text-center text-xs text-slate-600">
          Додайте помешкання з адресою — вони з'являться на карті
        </div>
      )}
    </div>
  );
}

// ─── Cards ────────────────────────────────────────────────────────────
function StarRating({ value, onChange, max = 5 }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: max }).map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange?.(i + 1)}
          className={`text-lg transition-all ${
            i < value ? 'text-amber-400' : 'text-slate-600'
          } ${
            onChange ? 'hover:text-amber-300 cursor-pointer' : 'cursor-default'
          }`}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function TagBadge({ label, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all border ${
        active
          ? 'bg-indigo-500 border-indigo-400 text-white'
          : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
      }`}
    >
      {label}
    </button>
  );
}

function StayCard({ stay, onDelete }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl overflow-hidden backdrop-blur-sm hover:border-slate-600/70 transition-all">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Building2 size={14} className="text-indigo-400 shrink-0" />
              <h3 className="font-semibold text-white text-sm truncate">
                {stay.name}
              </h3>
            </div>
            <p className="text-slate-400 text-xs flex items-center gap-1">
              <MapPin size={11} />
              {stay.city && `${stay.city}, `}
              {stay.address}
            </p>
          </div>
          <div className="shrink-0 flex items-baseline gap-1">
            <span className="text-indigo-300 font-bold text-sm">
              {stay.price}₴
            </span>
            <span className="text-slate-500 text-xs">/ніч</span>
          </div>
        </div>
        <div className="flex items-center gap-2 mt-3">
          {stay.wifi && (
            <span className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
              <Wifi size={10} /> Wi-Fi
            </span>
          )}
          {stay.kitchen && (
            <span className="flex items-center gap-1 text-xs text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full">
              <ChefHat size={10} /> Кухня
            </span>
          )}
          {stay.quiet && (
            <span className="flex items-center gap-1 text-xs text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-full">
              <Moon size={10} /> Тихо
            </span>
          )}
        </div>
        {stay.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {stay.tags.map((t) => (
              <span
                key={t}
                className="text-xs text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded-full"
              >
                {t}
              </span>
            ))}
          </div>
        )}
        {open && stay.note && (
          <p className="mt-3 text-xs text-slate-400 bg-slate-900/50 rounded-xl p-3 border border-slate-700/30">
            {stay.note}
          </p>
        )}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-700/40">
          {stay.phone && (
            <a
              href={`tel:${stay.phone}`}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-slate-300 text-xs transition-all"
            >
              <Phone size={12} /> Дзвонити
            </a>
          )}
          {stay.maps_link && (
            <a
              href={stay.maps_link}
              target="_blank"
              rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 text-xs transition-all"
            >
              <Navigation size={12} /> Маршрут
            </a>
          )}
          <button
            onClick={() => setOpen((o) => !o)}
            className="p-1.5 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-slate-400 transition-all"
          >
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            onClick={async () => {
              setDeleting(true);
              await onDelete(stay.id);
            }}
            disabled={deleting}
            className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-all"
          >
            {deleting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function EatCard({ eat, onDelete }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl overflow-hidden backdrop-blur-sm hover:border-slate-600/70 transition-all">
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Coffee size={14} className="text-amber-400 shrink-0" />
              <h3 className="font-semibold text-white text-sm truncate">
                {eat.name}
              </h3>
            </div>
            <p className="text-slate-400 text-xs flex items-center gap-1">
              <MapPin size={11} />
              {eat.city && `${eat.city}, `}
              {eat.address}
            </p>
          </div>
          <span className="text-amber-300 font-bold text-sm shrink-0">
            ~{eat.avg_check}₴
          </span>
        </div>
        <div className="flex items-center gap-3 mt-3">
          <div className="flex items-center gap-1.5">
            <Clock size={11} className="text-slate-500" />
            <StarRating value={eat.speed} max={5} />
          </div>
          <div className="flex items-center gap-1.5">
            <Star size={11} className="text-slate-500" />
            <StarRating value={eat.quality} max={5} />
          </div>
        </div>
        {eat.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {eat.tags.map((t) => (
              <span
                key={t}
                className="text-xs text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded-full"
              >
                {t}
              </span>
            ))}
          </div>
        )}
        {open && eat.note && (
          <p className="mt-3 text-xs text-slate-400 bg-slate-900/50 rounded-xl p-3 border border-slate-700/30">
            {eat.note}
          </p>
        )}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-700/40">
          {eat.maps_link && (
            <a
              href={eat.maps_link}
              target="_blank"
              rel="noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs transition-all"
            >
              <Navigation size={12} /> Маршрут
            </a>
          )}
          <button
            onClick={() => setOpen((o) => !o)}
            className="p-1.5 rounded-xl bg-slate-700/50 hover:bg-slate-700 text-slate-400 transition-all"
          >
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button
            onClick={async () => {
              setDeleting(true);
              await onDelete(eat.id);
            }}
            disabled={deleting}
            className="p-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-all"
          >
            {deleting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Trash2 size={14} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Modal ────────────────────────────────────────────────────────────
function Modal({ open, onClose, children }) {
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full sm:max-w-lg bg-slate-900 border border-slate-700/60 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

// ─── Forms ────────────────────────────────────────────────────────────
function StayForm({ onSave, onClose }) {
  const [form, setForm] = useState({
    name: '',
    city: '',
    address: '',
    maps_link: '',
    phone: '',
    price: '',
    wifi: false,
    kitchen: false,
    quiet: false,
    tags: [],
    note: '',
  });
  const [saving, setSaving] = useState(false);
  const s = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleTag = (t) =>
    s(
      'tags',
      form.tags.includes(t)
        ? form.tags.filter((x) => x !== t)
        : [...form.tags, t]
    );

  return (
    <div className="p-5">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-white font-semibold text-lg flex items-center gap-2">
          <Hotel size={18} className="text-indigo-400" /> Нове помешкання
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400"
        >
          <X size={18} />
        </button>
      </div>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Назва *</label>
            <input
              className={`${INPUT_BASE} focus:border-indigo-500`}
              placeholder="Готель / Апартаменти"
              value={form.name}
              onChange={(e) => s('name', e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Місто *</label>
            <AutocompleteInput
              value={form.city}
              onChange={(v) => s('city', v)}
              placeholder="Київ"
              searchFn={(q) => nominatimSearch(q, 'city')}
              accent="indigo"
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-1 block">
            Вулиця та будинок
          </label>
          <AutocompleteInput
            value={form.address}
            onChange={(v) => s('address', v)}
            placeholder="вул. Хрещатик, 1"
            searchFn={(q) =>
              nominatimSearch(
                `${q}${form.city ? ', ' + form.city : ''}`,
                'street'
              )
            }
            accent="indigo"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-500 mb-1 block">
              Google Maps
            </label>
            <input
              className={`${INPUT_BASE} focus:border-indigo-500`}
              placeholder="https://maps.google.com/..."
              value={form.maps_link}
              onChange={(e) => s('maps_link', e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Телефон</label>
            <input
              className={`${INPUT_BASE} focus:border-indigo-500`}
              placeholder="+380..."
              value={form.phone}
              onChange={(e) => s('phone', e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-1 block">
            Ціна за ніч (₴)
          </label>
          <input
            type="number"
            className={`${INPUT_BASE} focus:border-indigo-500`}
            placeholder="1500"
            value={form.price}
            onChange={(e) => s('price', e.target.value)}
          />
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-2 block">Зручності</label>
          <div className="flex gap-3">
            {[
              { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
              { key: 'kitchen', label: 'Кухня', icon: ChefHat },
              { key: 'quiet', label: 'Тихо', icon: Moon },
            ].map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => s(key, !form[key])}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border text-xs font-medium transition-all ${
                  form[key]
                    ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-800 border-slate-700 text-slate-500'
                }`}
              >
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-2 block">Теги</label>
          <div className="flex flex-wrap gap-1.5">
            {STAY_TAGS.map((t) => (
              <TagBadge
                key={t}
                label={t}
                active={form.tags.includes(t)}
                onClick={() => toggleTag(t)}
              />
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-1 block">Нотатка</label>
          <textarea
            className={`${INPUT_BASE} focus:border-indigo-500 resize-none`}
            rows={2}
            placeholder="Щось важливе..."
            value={form.note}
            onChange={(e) => s('note', e.target.value)}
          />
        </div>
      </div>
      <button
        onClick={async () => {
          if (!form.name || !form.city) return;
          setSaving(true);
          try {
            await onSave({ ...form, price: Number(form.price) || 0 });
            onClose();
          } finally {
            setSaving(false);
          }
        }}
        disabled={!form.name || !form.city || saving}
        className="mt-5 w-full py-3 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2"
      >
        {saving ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Check size={16} />
        )}{' '}
        Зберегти
      </button>
    </div>
  );
}

function EatForm({ onSave, onClose }) {
  const [form, setForm] = useState({
    name: '',
    city: '',
    address: '',
    maps_link: '',
    avg_check: '',
    speed: 3,
    quality: 3,
    tags: [],
    note: '',
  });
  const [saving, setSaving] = useState(false);
  const s = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const toggleTag = (t) =>
    s(
      'tags',
      form.tags.includes(t)
        ? form.tags.filter((x) => x !== t)
        : [...form.tags, t]
    );

  return (
    <div className="p-5">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-white font-semibold text-lg flex items-center gap-2">
          <Utensils size={18} className="text-amber-400" /> Нове місце
          харчування
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400"
        >
          <X size={18} />
        </button>
      </div>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Назва *</label>
            <input
              className={`${INPUT_BASE} focus:border-amber-500`}
              placeholder="Кафе / Їдальня"
              value={form.name}
              onChange={(e) => s('name', e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Місто *</label>
            <AutocompleteInput
              value={form.city}
              onChange={(v) => s('city', v)}
              placeholder="Київ"
              searchFn={(q) => nominatimSearch(q, 'city')}
              accent="amber"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Вулиця</label>
            <AutocompleteInput
              value={form.address}
              onChange={(v) => s('address', v)}
              placeholder="вул. Назва, 1"
              searchFn={(q) =>
                nominatimSearch(
                  `${q}${form.city ? ', ' + form.city : ''}`,
                  'street'
                )
              }
              accent="amber"
            />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 block">
              Google Maps
            </label>
            <input
              className={`${INPUT_BASE} focus:border-amber-500`}
              placeholder="https://..."
              value={form.maps_link}
              onChange={(e) => s('maps_link', e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-1 block">
            Середній чек (₴)
          </label>
          <input
            type="number"
            className={`${INPUT_BASE} focus:border-amber-500`}
            placeholder="250"
            value={form.avg_check}
            onChange={(e) => s('avg_check', e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-500 mb-2 block">
              ⚡ Швидкість
            </label>
            <StarRating value={form.speed} onChange={(v) => s('speed', v)} />
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-2 block">
              ⭐ Якість
            </label>
            <StarRating
              value={form.quality}
              onChange={(v) => s('quality', v)}
            />
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-2 block">Теги</label>
          <div className="flex flex-wrap gap-1.5">
            {EAT_TAGS.map((t) => (
              <TagBadge
                key={t}
                label={t}
                active={form.tags.includes(t)}
                onClick={() => toggleTag(t)}
              />
            ))}
          </div>
        </div>
        <div>
          <label className="text-xs text-slate-500 mb-1 block">Нотатка</label>
          <textarea
            className={`${INPUT_BASE} focus:border-amber-500 resize-none`}
            rows={2}
            value={form.note}
            onChange={(e) => s('note', e.target.value)}
          />
        </div>
      </div>
      <button
        onClick={async () => {
          if (!form.name || !form.city) return;
          setSaving(true);
          try {
            await onSave({ ...form, avg_check: Number(form.avg_check) || 0 });
            onClose();
          } finally {
            setSaving(false);
          }
        }}
        disabled={!form.name || !form.city || saving}
        className="mt-5 w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-900 font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2"
      >
        {saving ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Check size={16} />
        )}{' '}
        Зберегти
      </button>
    </div>
  );
}

function EmptyState({ type, onAdd }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div
        className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
          type === 'stay' ? 'bg-indigo-500/10' : 'bg-amber-500/10'
        }`}
      >
        {type === 'stay' ? (
          <Hotel size={28} className="text-indigo-400" />
        ) : (
          <Utensils size={28} className="text-amber-400" />
        )}
      </div>
      <p className="text-slate-400 text-sm mb-1 font-medium">
        Поки що порожньо
      </p>
      <p className="text-slate-600 text-xs mb-5">Додайте перше місце</p>
      <button
        onClick={onAdd}
        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
          type === 'stay'
            ? 'bg-indigo-500 hover:bg-indigo-400 text-white'
            : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
        }`}
      >
        <Plus size={15} /> Додати місце
      </button>
    </div>
  );
}

// ─── App ──────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState('stays');
  const [stays, setStays] = useState([]);
  const [eats, setEats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [showMap, setShowMap] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, e] = await Promise.all([
        sbFetch('stays', { query: '?order=created_at.desc' }),
        sbFetch('eats', { query: '?order=created_at.desc' }),
      ]);
      setStays(s);
      setEats(e);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addStay = async (data) => {
    const [c] = await sbFetch('stays', { method: 'POST', body: data });
    setStays((s) => [c, ...s]);
  };
  const addEat = async (data) => {
    const [c] = await sbFetch('eats', { method: 'POST', body: data });
    setEats((e) => [c, ...e]);
  };
  const deleteStay = async (id) => {
    await sbFetch('stays', { method: 'DELETE', query: `?id=eq.${id}` });
    setStays((s) => s.filter((x) => x.id !== id));
  };
  const deleteEat = async (id) => {
    await sbFetch('eats', { method: 'DELETE', query: `?id=eq.${id}` });
    setEats((e) => e.filter((x) => x.id !== id));
  };

  const filteredStays = useMemo(() => {
    const q = search.toLowerCase();
    return stays.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q)
    );
  }, [stays, search]);
  const filteredEats = useMemo(() => {
    const q = search.toLowerCase();
    return eats.filter(
      (e) =>
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.city?.toLowerCase().includes(q)
    );
  }, [eats, search]);

  const groupByCity = (items) =>
    items.reduce((acc, item) => {
      const city = item.city || 'Інше';
      if (!acc[city]) acc[city] = [];
      acc[city].push(item);
      return acc;
    }, {});

  return (
    <div
      className="min-h-screen bg-slate-950 text-white"
      style={{ fontFamily: "'DM Sans', system-ui, sans-serif" }}
    >
      <div className="fixed inset-0 pointer-events-none">
        <div
          className={`absolute top-0 left-1/2 -translate-x-1/2 w-96 h-64 rounded-full blur-3xl opacity-10 transition-colors duration-500 ${
            tab === 'stays' ? 'bg-indigo-500' : 'bg-amber-500'
          }`}
        />
      </div>

      {/* Header */}
      <div className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-xl border-b border-slate-800/60">
        <div className="max-w-lg mx-auto px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">
                TripStay & Eat
              </h1>
              <p className="text-xs text-slate-500">
                Відрядження під контролем · Спільна база
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={loadData}
                className="p-2 rounded-xl hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-all"
              >
                <RefreshCw
                  size={15}
                  className={loading ? 'animate-spin' : ''}
                />
              </button>
              {tab === 'stays' && (
                <button
                  onClick={() => setShowMap((v) => !v)}
                  className={`p-2 rounded-xl transition-all ${
                    showMap
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      : 'hover:bg-slate-800 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Map size={15} />
                </button>
              )}
              <button
                onClick={() => setModal(tab === 'stays' ? 'stay' : 'eat')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold text-sm transition-all ${
                  tab === 'stays'
                    ? 'bg-indigo-500 hover:bg-indigo-400 text-white'
                    : 'bg-amber-500 hover:bg-amber-400 text-slate-900'
                }`}
              >
                <Plus size={15} /> Додати
              </button>
            </div>
          </div>

          <div className="relative mb-3">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            />
            <input
              className="w-full bg-slate-800/60 border border-slate-700/50 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-slate-600"
              placeholder="Пошук за назвою або містом..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div className="flex bg-slate-800/50 rounded-xl p-1">
            <button
              onClick={() => setTab('stays')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === 'stays'
                  ? 'bg-indigo-500 text-white shadow-lg'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Hotel size={14} /> Помешкання
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  tab === 'stays' ? 'bg-indigo-400/40' : 'bg-slate-700'
                }`}
              >
                {stays.length}
              </span>
            </button>
            <button
              onClick={() => setTab('eats')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === 'eats'
                  ? 'bg-amber-500 text-slate-900 shadow-lg'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              <Utensils size={14} /> Харчування
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  tab === 'eats' ? 'bg-amber-600/40' : 'bg-slate-700'
                }`}
              >
                {eats.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 py-4 pb-24">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 size={28} className="animate-spin text-indigo-400" />
            <p className="text-slate-500 text-sm">Завантаження...</p>
          </div>
        )}

        {error && (
          <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
            <AlertCircle size={28} className="text-red-400" />
            <p className="text-slate-300 text-sm font-medium">
              Помилка з'єднання
            </p>
            <p className="text-slate-500 text-xs">{error}</p>
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-all"
            >
              <RefreshCw size={14} /> Спробувати знову
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          tab === 'stays' &&
          (() => {
            const groups = groupByCity(filteredStays);
            return (
              <>
                {showMap && <LeafletMap stays={filteredStays} />}
                {Object.keys(groups).length === 0 ? (
                  <EmptyState type="stay" onAdd={() => setModal('stay')} />
                ) : (
                  Object.entries(groups).map(([city, items]) => (
                    <div key={city} className="mb-6">
                      <div className="flex items-center gap-2 mb-3">
                        <MapPin size={13} className="text-indigo-400" />
                        <h2 className="text-sm font-semibold text-slate-300">
                          {city}
                        </h2>
                        <span className="text-xs text-slate-600 ml-auto">
                          {items.length} місць
                        </span>
                      </div>
                      <div className="space-y-2">
                        {items.map((s) => (
                          <StayCard key={s.id} stay={s} onDelete={deleteStay} />
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </>
            );
          })()}

        {!loading &&
          !error &&
          tab === 'eats' &&
          (() => {
            const groups = groupByCity(filteredEats);
            return Object.keys(groups).length === 0 ? (
              <EmptyState type="eat" onAdd={() => setModal('eat')} />
            ) : (
              Object.entries(groups).map(([city, items]) => (
                <div key={city} className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin size={13} className="text-amber-400" />
                    <h2 className="text-sm font-semibold text-slate-300">
                      {city}
                    </h2>
                    <span className="text-xs text-slate-600 ml-auto">
                      {items.length} місць
                    </span>
                  </div>
                  <div className="space-y-2">
                    {items.map((e) => (
                      <EatCard key={e.id} eat={e} onDelete={deleteEat} />
                    ))}
                  </div>
                </div>
              ))
            );
          })()}
      </div>

      <Modal open={modal === 'stay'} onClose={() => setModal(null)}>
        <StayForm onSave={addStay} onClose={() => setModal(null)} />
      </Modal>
      <Modal open={modal === 'eat'} onClose={() => setModal(null)}>
        <EatForm onSave={addEat} onClose={() => setModal(null)} />
      </Modal>
    </div>
  );
}
