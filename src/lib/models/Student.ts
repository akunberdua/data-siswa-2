import mongoose, { Schema, Document } from 'mongoose';

export interface IStudent extends Document {
  userId: mongoose.Types.ObjectId;
  // Section 1: Data Diri & Sekolah
  namaLengkap: string;
  nisn: string;
  kelas: string;
  noWhatsapp: string;
  jenisKelamin: string;
  tahunMasuk: string;

  // Section 2: Kondisi Ekonomi & Status Keluarga
  statusOrtu: string;
  pekerjaanOrtu: string;
  penghasilanOrtu: string;
  jumlahTanggungan: number;
  statusRumah: string;
  dayaListrik: string;

  // Section 3: Alamat & Lokasi
  alamat: string;
  latitude: number;
  longitude: number;

  // Section 4: Foto Rumah
  fotoDepan: string;
  fotoDalam: string;

  // Verification
  statusVerifikasi: 'Belum Diverifikasi' | 'Valid' | 'Perlu Survei' | 'Tidak Valid';
  
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    // Section 1
    namaLengkap: { type: String, required: true },
    nisn: { type: String, required: true },
    kelas: { type: String, required: true },
    noWhatsapp: { type: String, required: true },
    jenisKelamin: { type: String, required: true },
    tahunMasuk: { type: String, required: true },

    // Section 2
    statusOrtu: { type: String, required: true },
    pekerjaanOrtu: { type: String, required: true },
    penghasilanOrtu: { type: String, required: true },
    jumlahTanggungan: { type: Number, required: true },
    statusRumah: { type: String, required: true },
    dayaListrik: { type: String, required: true },

    // Section 3
    alamat: { type: String, required: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },

    // Section 4
    fotoDepan: { type: String, default: '' },
    fotoDalam: { type: String, default: '' },

    // Verification
    statusVerifikasi: {
      type: String,
      enum: ['Belum Diverifikasi', 'Valid', 'Perlu Survei', 'Tidak Valid'],
      default: 'Belum Diverifikasi',
    },
  },
  { timestamps: true }
);

export default mongoose.models.Student || mongoose.model<IStudent>('Student', StudentSchema);
