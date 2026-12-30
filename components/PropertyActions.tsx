"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "./Dialog";
import { IconCheck } from "./icons";
import { newId, useStore } from "@/lib/store";
import { todayISO } from "@/lib/date";

interface InquiryProps {
  open: boolean;
  onClose: () => void;
  propertyId: string;
  propertyName: string;
  unitNumber?: string;
  initialKind?: "tanya" | "survei";
}

function normalizePhone(raw: string): string {
  return raw.replace(/[\s\-().]/g, "");
}

function validPhone(raw: string): boolean {
  const p = normalizePhone(raw);
  return /^(\+?62|0)8\d{7,12}$/.test(p);
}

export function InquiryDialog({ open, onClose, propertyId, propertyName, unitNumber, initialKind = "tanya" }: InquiryProps) {
  const { addInquiry } = useStore();
  const [kind, setKind] = useState<"tanya" | "survei">(initialKind);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setKind(initialKind);
      setErrors({});
      setDone(false);
    }
  }, [open, initialKind]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Tulis nama Anda, minimal 2 huruf.";
    if (!validPhone(phone)) next.phone = "Nomor WhatsApp harus diawali 08 atau +628, 10 sampai 15 digit.";
    if (message.trim().length < 5) next.message = "Tulis pertanyaan atau permintaan jadwal survei.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    addInquiry({
      id: newId("inq"),
      propertyId,
      unitId: unitNumber ? `${propertyId}-${unitNumber}` : undefined,
      kind,
      name: name.trim(),
      phone,
      message: message.trim(),
      createdAt: todayISO(),
    });
    setDone(true);
  };

  const resetAndClose = () => {
    setName("");
    setPhone("");
    setMessage("");
    setErrors({});
    setDone(false);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={resetAndClose}
      title={done ? "Pesan tersimpan" : kind === "survei" ? "Jadwalkan survei" : "Tanya pemilik"}
    >
      {done ? (
        <div className="space-y-4">
          <p className="flex items-center gap-2 font-semibold text-green">
            <IconCheck size={20} /> Pertanyaan Anda tercatat di prototipe ini.
          </p>
          <p className="text-sm text-muted">
            Di versi produksi, pesan ini akan diteruskan ke pemilik {propertyName}
            {unitNumber ? ` untuk kamar ${unitNumber}` : ""} lewat WhatsApp atau kotak masuk portal pemilik. Prototipe ini tidak mengirim pesan keluar.
          </p>
          <div className="flex justify-end">
            <button type="button" className="btn btn-green" onClick={resetAndClose}>
              Tutup
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <p className="text-sm text-muted">
            Untuk <span className="font-semibold text-ink">{propertyName}</span>
            {unitNumber ? `, kamar ${unitNumber}` : ""}. Pemilik tidak melihat nama penghuni lain.
          </p>

          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Jenis pesan</legend>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex min-h-11 items-center gap-2 text-sm">
                <input type="radio" name="kind" value="tanya" checked={kind === "tanya"} onChange={() => setKind("tanya")} />
                Tanya ketersediaan
              </label>
              <label className="inline-flex min-h-11 items-center gap-2 text-sm">
                <input type="radio" name="kind" value="survei" checked={kind === "survei"} onChange={() => setKind("survei")} />
                Minta jadwal survei
              </label>
            </div>
          </fieldset>

          <div>
            <label htmlFor="inq-name" className="mb-1 block text-sm font-semibold">
              Nama Anda
            </label>
            <input
              id="inq-name"
              className="field"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "inq-name-err" : undefined}
              placeholder="Nama untuk pemilik"
            />
            {errors.name ? (
              <p id="inq-name-err" className="mt-1 text-sm font-medium text-red">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="inq-phone" className="mb-1 block text-sm font-semibold">
              Nomor WhatsApp
            </label>
            <input
              id="inq-phone"
              className="field"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "inq-phone-err" : undefined}
              placeholder="08xxxxxxxxxx"
            />
            {errors.phone ? (
              <p id="inq-phone-err" className="mt-1 text-sm font-medium text-red">
                {errors.phone}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="inq-msg" className="mb-1 block text-sm font-semibold">
              Pesan
            </label>
            <textarea
              id="inq-msg"
              className="field min-h-24"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? "inq-msg-err" : undefined}
              placeholder={kind === "survei" ? "Contoh: Saya ingin survei hari Sabtu pagi." : "Contoh: Apakah kamar 205 masih kosong bulan depan?"}
            />
            {errors.message ? (
              <p id="inq-msg-err" className="mt-1 text-sm font-medium text-red">
                {errors.message}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" className="btn btn-outline" onClick={resetAndClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              {kind === "survei" ? "Kirim permintaan survei" : "Kirim pertanyaan"}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}

const REPORT_REASONS = [
  "Kamar ternyata sudah terisi",
  "Harga tidak sesuai",
  "Fasilitas tidak sesuai",
  "Lokasi tidak sesuai",
  "Lainnya",
];

interface ReportProps {
  open: boolean;
  onClose: () => void;
  propertyId: string;
  propertyName: string;
  unitNumber?: string;
}

export function ReportDialog({ open, onClose, propertyId, propertyName, unitNumber }: ReportProps) {
  const { addReport } = useStore();
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason(REPORT_REASONS[0]);
      setNote("");
      setDone(false);
      setError("");
    }
  }, [open]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (note.trim().length < 3 && reason === "Lainnya") {
      setError("Tuliskan apa yang tidak sesuai, minimal 3 huruf.");
      return;
    }
    addReport({
      id: newId("rep"),
      propertyId,
      unitId: unitNumber ? `${propertyId}-${unitNumber}` : undefined,
      reason,
      note: note.trim(),
      createdAt: todayISO(),
      resolved: false,
    });
    setDone(true);
  };

  return (
    <Dialog open={open} onClose={onClose} title={done ? "Laporan terkirim" : "Laporkan data tidak akurat"}>
      {done ? (
        <div className="space-y-4">
          <p className="flex items-center gap-2 font-semibold text-green">
            <IconCheck size={20} /> Terima kasih, laporan Anda tercatat.
          </p>
          <p className="text-sm text-muted">
            Di versi produksi, laporan ini masuk ke antrean pemeriksaan admin dan portal pemilik {propertyName}. Prototipe menyimpannya di peramban ini saja.
          </p>
          <div className="flex justify-end">
            <button type="button" className="btn btn-green" onClick={onClose}>
              Tutup
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <p className="text-sm text-muted">
            Bantu jaga data tetap akurat untuk <span className="font-semibold text-ink">{propertyName}</span>
            {unitNumber ? `, kamar ${unitNumber}` : ""}.
          </p>
          <fieldset>
            <legend className="mb-1.5 text-sm font-semibold">Apa yang tidak sesuai?</legend>
            <div className="space-y-1">
              {REPORT_REASONS.map((r) => (
                <label key={r} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
                  {r}
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="rep-note" className="mb-1 block text-sm font-semibold">
              Catatan tambahan {reason === "Lainnya" ? "(wajib)" : "(opsional)"}
            </label>
            <textarea
              id="rep-note"
              className="field min-h-20"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "rep-note-err" : undefined}
              placeholder="Contoh: Saya survei kemarin, kamar sudah ditempati."
            />
            {error ? (
              <p id="rep-note-err" className="mt-1 text-sm font-medium text-red">
                {error}
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary">
              Kirim laporan
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
