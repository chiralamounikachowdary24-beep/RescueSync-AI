import mongoose, { Schema, Document } from 'mongoose';

export interface IWeatherRecord extends Document {
  location: { lat: number; lng: number; name: string };
  emergencyId?: mongoose.Types.ObjectId;
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  rainfallMmHr: number;
  condition: string;
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE';
  source: 'OpenWeatherMap' | 'Simulated';
  observedAt: Date;
  createdAt: Date;
}

const WeatherRecordSchema = new Schema<IWeatherRecord>(
  {
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      name: { type: String, required: true },
    },
    emergencyId: { type: Schema.Types.ObjectId, ref: 'Emergency', index: true },
    temperatureC: { type: Number, required: true },
    humidityPct: { type: Number, required: true },
    windSpeedKmh: { type: Number, required: true },
    rainfallMmHr: { type: Number, required: true },
    condition: { type: String, required: true },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MODERATE', 'HIGH', 'SEVERE'],
      default: 'MODERATE',
    },
    source: { type: String, enum: ['OpenWeatherMap', 'Simulated'], default: 'Simulated' },
    observedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const WeatherRecord = mongoose.model<IWeatherRecord>('WeatherRecord', WeatherRecordSchema);
