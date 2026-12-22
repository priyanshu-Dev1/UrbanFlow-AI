import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Camera, Crosshair, WifiOff, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import type {
  DataSourceType,
  IssueCategory,
  WaterIssueReport,
  WaterWard,
} from '../types/water';
import {
  CATEGORY_LABELS,
  DATA_QUALITY_LABELS,
  SOURCE_DESCRIPTIONS,
  SOURCE_LABELS,
  evaluateDataQuality,
  generateReportId,
  isValidDrainBlockedPct,
  isValidLatitude,
  isValidLongitude,
  isValidRainfallMmHr,
  isValidWaterDepthCm,
  parseStrictNumber,
} from '../lib/analytics';
import { getDataQualityTextColor } from './format';

interface IssueReportFormProps {
  wards: WaterWard[];
  existingReportIds: string[];
  initialCoords: [number, number] | null;
  isOffline: boolean;
  onSubmitReport: (report: WaterIssueReport) => Promise<boolean>;
  onCancel: () => void;
}

interface FormErrors {
  title?: string;
  addressNote?: string;
  description?: string;
  latitude?: string;
  longitude?: string;
  waterDepthCm?: string;
  rainfallAtReportMmHr?: string;
  drainBlockedPct?: string;
  photo?: string;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function IssueReportForm({
  wards,
  existingReportIds,
  initialCoords,
  isOffline,
  onSubmitReport,
  onCancel,
}: IssueReportFormProps) {
  const defaultWard = wards[0];
  const [title, setTitle] = useState('');
  const [wardId, setWardId] = useState(defaultWard?.id ?? 'w-fsouth');
  const [category, setCategory] = useState<IssueCategory>('waterlogging');
  const [source, setSource] = useState<DataSourceType>('citizen_report');
  const [addressNote, setAddressNote] = useState('');
  const [description, setDescription] = useState('');
  const [reportedBy, setReportedBy] = useState('');
  const [waterDepthInput, setWaterDepthInput] = useState('');
  const [rainfallInput, setRainfallInput] = useState('');
  const [blockageInput, setBlockageInput] = useState('');
  const [latInput, setLatInput] = useState(
    initialCoords ? initialCoords[0].toFixed(5) : defaultWard.center[0].toFixed(5)
  );
  const [lngInput, setLngInput] = useState(
    initialCoords ? initialCoords[1].toFixed(5) : defaultWard.center[1].toFixed(5)
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [photoFileName, setPhotoFileName] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);

  useEffect(() => {
    if (initialCoords) {
      setLatInput(initialCoords[0].toFixed(5));
      setLngInput(initialCoords[1].toFixed(5));
    }
  }, [initialCoords]);

  // Mini coordinate picker Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const parsedLat = parseStrictNumber(latInput);
    const parsedLng = parseStrictNumber(lngInput);
    const initLat = isValidLatitude(parsedLat) ? parsedLat : defaultWard?.center[0] ?? 19.076;
    const initLng = isValidLongitude(parsedLng) ? parsedLng : defaultWard?.center[1] ?? 72.868;

    const map = L.map(mapContainerRef.current, {
      center: [initLat, initLng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      className: 'osm-dark-tiles',
    }).addTo(map);

    const marker = L.circleMarker([initLat, initLng], {
      radius: 9,
      color: '#38BDF8',
      weight: 2.5,
      fillColor: '#0EA5E9',
      fillOpacity: 0.65,
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;
      setLatInput(lat.toFixed(5));
      setLngInput(lng.toFixed(5));
      marker.setLatLng([lat, lng]);
    });

    mapRef.current = map;
    markerRef.current = marker;
    setTimeout(() => map.invalidateSize(), 120);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Intentionally mounted once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep picker marker synced only when numeric coords are strictly valid and within bounds
  useEffect(() => {
    const lat = parseStrictNumber(latInput);
    const lng = parseStrictNumber(lngInput);
    if (!isValidLatitude(lat) || !isValidLongitude(lng)) return;
    if (markerRef.current) markerRef.current.setLatLng([lat, lng]);
    if (mapRef.current) mapRef.current.setView([lat, lng], mapRef.current.getZoom());
  }, [latInput, lngInput]);

  const handleWardChange = (nextWardId: string) => {
    setWardId(nextWardId);
    const w = wards.find((item) => item.id === nextWardId);
    if (w) {
      setLatInput(w.center[0].toFixed(5));
      setLngInput(w.center[1].toFixed(5));
    }
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported in this browser.');
      return;
    }
    setGeoMessage('Requesting device coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatInput(pos.coords.latitude.toFixed(5));
        setLngInput(pos.coords.longitude.toFixed(5));
        setGeoMessage('Coordinates updated from browser location.');
      },
      () => {
        setGeoMessage('Location permission denied — pick a point on the map instead.');
      },
      { timeout: 6000 }
    );
  };

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, photo: 'Please select a JPEG, PNG, or WebP image file.' }));
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, photo: 'Image must be smaller than 6 MB.' }));
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      setPhotoDataUrl(compressed);
      setPhotoFileName(file.name);
      setErrors((prev) => ({ ...prev, photo: undefined }));
    } catch {
      setErrors((prev) => ({ ...prev, photo: 'Failed to process selected image.' }));
    }
  };

  // Live preview of Data Quality Score based on strictly parsed, bounded fields
  const liveQuality = useMemo(() => {
    const parsedDepth = waterDepthInput.trim() === '' ? null : parseStrictNumber(waterDepthInput);
    const parsedRain = rainfallInput.trim() === '' ? null : parseStrictNumber(rainfallInput);
    const parsedBlock = blockageInput.trim() === '' ? null : parseStrictNumber(blockageInput);
    const parsedLat = parseStrictNumber(latInput);
    const parsedLng = parseStrictNumber(lngInput);

    const previewReport: WaterIssueReport = {
      id: 'PREVIEW',
      title: title || 'Draft',
      wardId,
      category,
      status: 'reported',
      source,
      waterDepthCm: waterDepthInput.trim() === '' ? null : parsedDepth ?? NaN,
      latitude: parsedLat ?? NaN,
      longitude: parsedLng ?? NaN,
      addressNote,
      description,
      photoDataUrl,
      reportedBy: reportedBy || 'Anonymous',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      rainfallAtReportMmHr: rainfallInput.trim() === '' ? null : parsedRain ?? NaN,
      drainBlockedPct: blockageInput.trim() === '' ? null : parsedBlock ?? NaN,
      syncState: isOffline ? 'pending_sync' : 'local_saved',
    };

    return evaluateDataQuality(previewReport);
  }, [
    title,
    wardId,
    category,
    source,
    waterDepthInput,
    rainfallInput,
    blockageInput,
    latInput,
    lngInput,
    addressNote,
    description,
    photoDataUrl,
    reportedBy,
    isOffline,
  ]);

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (title.trim().length < 5) {
      next.title = 'Enter a concise issue title (at least 5 characters).';
    }
    if (addressNote.trim().length < 3) {
      next.addressNote = 'Provide a street landmark or junction name.';
    }
    if (description.trim().length < 10) {
      next.description = 'Describe the observed water issue (at least 10 characters).';
    }

    const lat = parseStrictNumber(latInput);
    const lng = parseStrictNumber(lngInput);
    if (!isValidLatitude(lat)) {
      next.latitude = 'Enter a valid latitude (-90 to 90).';
    }
    if (!isValidLongitude(lng)) {
      next.longitude = 'Enter a valid longitude (-180 to 180).';
    }

    if (waterDepthInput.trim() !== '') {
      const depth = parseStrictNumber(waterDepthInput);
      if (!isValidWaterDepthCm(depth)) {
        next.waterDepthCm = 'Depth must be a number between 0 and 300 cm.';
      }
    }
    if (rainfallInput.trim() !== '') {
      const rain = parseStrictNumber(rainfallInput);
      if (!isValidRainfallMmHr(rain)) {
        next.rainfallAtReportMmHr = 'Rainfall must be a number between 0 and 400 mm/hr.';
      }
    }
    if (blockageInput.trim() !== '') {
      const pct = parseStrictNumber(blockageInput);
      if (!isValidDrainBlockedPct(pct)) {
        next.drainBlockedPct = 'Blockage must be a number between 0 and 100%.';
      }
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const lat = parseStrictNumber(latInput);
    const lng = parseStrictNumber(lngInput);
    if (!isValidLatitude(lat) || !isValidLongitude(lng)) return;

    const depth = waterDepthInput.trim() === '' ? null : parseStrictNumber(waterDepthInput);
    const rain = rainfallInput.trim() === '' ? null : parseStrictNumber(rainfallInput);
    const block = blockageInput.trim() === '' ? null : parseStrictNumber(blockageInput);

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const newReport: WaterIssueReport = {
        id: generateReportId(existingReportIds),
        title: title.trim(),
        wardId,
        category,
        status: 'reported',
        source,
        waterDepthCm: depth !== null ? Math.round(depth) : null,
        latitude: lat,
        longitude: lng,
        addressNote: addressNote.trim(),
        description: description.trim(),
        photoDataUrl,
        photoCaption: photoFileName ? `Uploaded evidence — ${photoFileName}` : undefined,
        reportedBy:
          reportedBy.trim() ||
          (source === 'field_observation'
            ? 'Field Inspector'
            : source === 'simulated_drill'
            ? 'Preparedness Simulation'
            : 'Citizen Reporter'),
        createdAt: now,
        updatedAt: now,
        rainfallAtReportMmHr: rain !== null ? Math.round(rain) : null,
        drainBlockedPct: block !== null ? Math.round(block) : null,
        syncState: isOffline ? 'pending_sync' : 'local_saved',
      };

      await onSubmitReport(newReport);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-12">
      {/* Main Form Column */}
      <div className="space-y-6 rounded-xl border border-[#223044] bg-[#111822] p-6 lg:col-span-8">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#223044] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">Log Waterlogging or Drainage Issue</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Reports save in browser storage on this device only. No backend server sync or offline app-shell caching (Service Worker) is configured.
            </p>
          </div>
          {isOffline && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
              <WifiOff className="h-3.5 w-3.5" />
              <span>Disconnected mode — will flag in Local Queue (no server upload)</span>
            </span>
          )}
        </div>

        {/* Title & Category */}
        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label htmlFor="report-title" className="block text-xs font-medium text-slate-300">
              Issue Title <span className="text-red-400">*</span>
            </label>
            <input
              id="report-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Knee-deep waterlogging outside station west exit"
              aria-invalid={Boolean(errors.title)}
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title}</p>}
          </div>
          <div className="sm:col-span-4">
            <label htmlFor="report-category" className="block text-xs font-medium text-slate-300">
              Category
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as IssueCategory)}
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Ward, Landmark, Reporter */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="report-ward" className="block text-xs font-medium text-slate-300">
              Civic Ward / Zone
            </label>
            <select
              id="report-ward"
              value={wardId}
              onChange={(e) => handleWardChange(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-sm text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="report-address" className="block text-xs font-medium text-slate-300">
              Street / Landmark <span className="text-red-400">*</span>
            </label>
            <input
              id="report-address"
              type="text"
              value={addressNote}
              onChange={(e) => setAddressNote(e.target.value)}
              placeholder="e.g. Near Link Road signal"
              aria-invalid={Boolean(errors.addressNote)}
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {errors.addressNote && <p className="mt-1 text-xs text-red-400">{errors.addressNote}</p>}
          </div>
          <div>
            <label htmlFor="report-by" className="block text-xs font-medium text-slate-300">
              Reporter Name (optional)
            </label>
            <input
              id="report-by"
              type="text"
              value={reportedBy}
              onChange={(e) => setReportedBy(e.target.value)}
              placeholder="e.g. Ward Patrol / Resident"
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Source classification (honest labeling) */}
        <div>
          <span className="block text-xs font-medium text-slate-300">Data Source Classification</span>
          <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
            {(['citizen_report', 'field_observation', 'simulated_drill'] as DataSourceType[]).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSource(src)}
                className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  source === src
                    ? 'border-sky-500 bg-sky-500/10 text-slate-100'
                    : 'border-[#223044] bg-[#0B1117] text-slate-400 hover:bg-[#16202E] hover:text-slate-200'
                }`}
              >
                <p className="text-xs font-semibold">{SOURCE_LABELS[src]}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{SOURCE_DESCRIPTIONS[src]}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Measurements (optional, transparently reflected in Data Quality) */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="report-depth" className="block text-xs font-medium text-slate-300">
              Water Depth (cm)
            </label>
            <input
              id="report-depth"
              type="number"
              min="0"
              max="300"
              value={waterDepthInput}
              onChange={(e) => setWaterDepthInput(e.target.value)}
              placeholder="Leave blank if unknown"
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 font-mono text-sm tabular-nums text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {errors.waterDepthCm && <p className="mt-1 text-xs text-red-400">{errors.waterDepthCm}</p>}
          </div>
          <div>
            <label htmlFor="report-rain" className="block text-xs font-medium text-slate-300">
              Rainfall Rate (mm/hr)
            </label>
            <input
              id="report-rain"
              type="number"
              min="0"
              max="400"
              value={rainfallInput}
              onChange={(e) => setRainfallInput(e.target.value)}
              placeholder="Optional observation"
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 font-mono text-sm tabular-nums text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {errors.rainfallAtReportMmHr && (
              <p className="mt-1 text-xs text-red-400">{errors.rainfallAtReportMmHr}</p>
            )}
          </div>
          <div>
            <label htmlFor="report-blockage" className="block text-xs font-medium text-slate-300">
              Drain Blockage (%)
            </label>
            <input
              id="report-blockage"
              type="number"
              min="0"
              max="100"
              value={blockageInput}
              onChange={(e) => setBlockageInput(e.target.value)}
              placeholder="0–100 (optional)"
              className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 font-mono text-sm tabular-nums text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            {errors.drainBlockedPct && <p className="mt-1 text-xs text-red-400">{errors.drainBlockedPct}</p>}
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="report-description" className="block text-xs font-medium text-slate-300">
            Observation Details <span className="text-red-400">*</span>
          </label>
          <textarea
            id="report-description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe affected lanes, traffic impact, visible debris, or recurring water buildup..."
            aria-invalid={Boolean(errors.description)}
            className="mt-1.5 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
          {errors.description && <p className="mt-1 text-xs text-red-400">{errors.description}</p>}
        </div>

        {/* Photo Upload */}
        <div>
          <span className="block text-xs font-medium text-slate-300">Photo Evidence (stored locally)</span>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#223044] bg-[#0B1117] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-[#16202E]">
              <Camera className="h-4 w-4 text-sky-400" />
              <span>{photoDataUrl ? 'Replace Photo' : 'Attach Photo'}</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
              />
            </label>
            {photoFileName && (
              <div className="inline-flex items-center gap-2 text-xs text-slate-300">
                <span>{photoFileName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl(null);
                    setPhotoFileName(null);
                  }}
                  aria-label="Remove attached photo"
                  className="rounded p-1 text-slate-400 hover:bg-[#16202E] hover:text-slate-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
          {errors.photo && <p className="mt-1 text-xs text-red-400">{errors.photo}</p>}
          {photoDataUrl && (
            <img
              src={photoDataUrl}
              alt="Uploaded report preview"
              className="mt-3 h-36 w-52 rounded-lg border border-[#223044] object-cover"
            />
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#223044] pt-5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-[#16202E]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-500 disabled:opacity-60"
          >
            {submitting
              ? 'Saving Locally...'
              : isOffline
              ? 'Save to Local Queue'
              : 'Submit Report Locally'}
          </button>
        </div>
      </div>

      {/* Right Column: Coordinate Picker + Live Data Quality Preview */}
      <div className="space-y-5 lg:col-span-4">
        <div className="overflow-hidden rounded-xl border border-[#223044] bg-[#111822]">
          <div className="flex items-center justify-between border-b border-[#223044] px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">Location Pin</h3>
              <p className="text-[11px] text-slate-400">Click map to adjust exact coordinates</p>
            </div>
            <button
              type="button"
              onClick={handleUseLocation}
              className="inline-flex items-center gap-1 rounded-lg border border-[#223044] bg-[#0B1117] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 whitespace-nowrap hover:bg-[#16202E]"
            >
              <Crosshair className="h-3 w-3 text-sky-400" />
              <span>Use GPS</span>
            </button>
          </div>
          <div ref={mapContainerRef} className="h-56 w-full z-0" />
          <div className="grid grid-cols-2 gap-3 p-4">
            <div>
              <label htmlFor="report-lat" className="block text-[11px] text-slate-400">
                Latitude
              </label>
              <input
                id="report-lat"
                type="text"
                value={latInput}
                onChange={(e) => setLatInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 focus:border-sky-500 focus:outline-none"
              />
              {errors.latitude && <p className="mt-1 text-[11px] text-red-400">{errors.latitude}</p>}
            </div>
            <div>
              <label htmlFor="report-lng" className="block text-[11px] text-slate-400">
                Longitude
              </label>
              <input
                id="report-lng"
                type="text"
                value={lngInput}
                onChange={(e) => setLngInput(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#223044] bg-[#0B1117] px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 focus:border-sky-500 focus:outline-none"
              />
              {errors.longitude && <p className="mt-1 text-[11px] text-red-400">{errors.longitude}</p>}
            </div>
          </div>
          {geoMessage && <p className="px-4 pb-3 text-[11px] text-sky-300">{geoMessage}</p>}
        </div>

        {/* Live Data Quality Indicator Preview */}
        <div className="rounded-xl border border-[#223044] bg-[#111822] p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-100">Evidence Quality Preview</h3>
            <span className={`font-mono text-lg font-semibold tabular-nums ${getDataQualityTextColor(liveQuality.level)}`}>
              {liveQuality.score}%
            </span>
          </div>
          <p className={`mt-0.5 text-xs font-medium ${getDataQualityTextColor(liveQuality.level)}`}>
            {DATA_QUALITY_LABELS[liveQuality.level]}
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#1C2838]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                liveQuality.level === 'high'
                  ? 'bg-emerald-500'
                  : liveQuality.level === 'moderate'
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${liveQuality.score}%` }}
            />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            Missing measurements are never silently fabricated. Leaving depth or rainfall blank transparently lowers confidence so dispatchers know to verify first.
          </p>
          <div className="mt-4 space-y-1.5 text-xs">
            {liveQuality.verifiedSignals.map((sig) => (
              <div key={sig} className="flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span className="text-slate-300">{sig}</span>
              </div>
            ))}
            {liveQuality.missingFields.map((miss) => (
              <div key={miss} className="flex items-center gap-1.5 text-amber-400">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span className="text-slate-400">Missing: {miss}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}
