import React, { useEffect, useState } from 'react';
import { CloudRain, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { api } from '../services/api';

export const WeatherAndPredictivePage: React.FC<{ mode: 'weather' | 'predictive' }> = ({ mode }) => {
  const [weather, setWeather] = useState<any>(null);
  const [pred, setPred] = useState<any>(null);
  const [rainfall, setRainfall] = useState(65);
  const [pop, setPop] = useState(2400);

  useEffect(() => {
    api.get('/operations/weather?lat=17.385&lng=78.4867&name=Hyderabad').then((res) => {
      setWeather(res.data.data.weather);
    });
    runPredictive(65, 2400);
  }, []);

  const runPredictive = async (r: number, p: number) => {
    const res = await api.post('/ai/predict', {
      rainfallMmHr: r,
      windSpeedKmh: 42,
      affectedPopulation: p,
      routeDistanceKm: 16,
      roadblocksCount: 1,
    });
    setPred(res.data.data);
  };

  if (mode === 'weather') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-xl font-bold text-white">Weather Intelligence</h1>
          <p className="text-xs text-slate-400">Live OpenWeatherMap / clearly labeled simulation adapter telemetry</p>
        </div>
        {weather && (
          <div className="glass-panel max-w-2xl rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CloudRain className="h-8 w-8 text-cyan-400" />
                <div>
                  <div className="text-lg font-bold text-white">{weather.location.name}</div>
                  <div className="text-xs text-slate-400">{weather.condition} · Source: {weather.source}</div>
                </div>
              </div>
              <span className="rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-300">
                Risk: {weather.riskLevel}
              </span>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-[11px] text-slate-400">Rainfall</div>
                <div className="mt-1 text-lg font-bold text-cyan-300">{weather.rainfallMmHr} mm/hr</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-[11px] text-slate-400">Wind Speed</div>
                <div className="mt-1 text-lg font-bold text-white">{weather.windSpeedKmh} km/h</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-[11px] text-slate-400">Temperature</div>
                <div className="mt-1 text-lg font-bold text-white">{weather.temperatureC} °C</div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <div className="text-[11px] text-slate-400">Humidity</div>
                <div className="mt-1 text-lg font-bold text-white">{weather.humidityPct}%</div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Predictive Analytics</h1>
          <p className="text-xs text-slate-400">Academic risk scoring, multi-horizon supply demand forecasting & delay risk</p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <label className="text-slate-300">
            Rain (mm/hr):
            <input
              type="number"
              value={rainfall}
              onChange={(e) => setRainfall(Number(e.target.value))}
              className="ml-2 w-20 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white"
            />
          </label>
          <label className="text-slate-300">
            Population:
            <input
              type="number"
              value={pop}
              onChange={(e) => setPop(Number(e.target.value))}
              className="ml-2 w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-white"
            />
          </label>
          <button
            onClick={() => runPredictive(rainfall, pop)}
            className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 px-3 py-1.5 font-bold text-slate-950"
          >
            <TrendingUp className="h-3.5 w-3.5" /> Forecast
          </button>
        </div>
      </div>

      {pred && (
        <>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            {pred.disclaimer}
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-400">Emergency Risk Score</div>
              <div className="mt-2 text-3xl font-extrabold text-rose-400">{pred.riskPrediction.riskScore}/100</div>
              <div className="mt-1 text-xs font-semibold text-white">
                Category: {pred.riskPrediction.riskCategory} (Conf: {Math.round(pred.riskPrediction.confidence * 100)}%)
              </div>
              <p className="mt-2 text-xs text-slate-400">{pred.riskPrediction.recommendedAction}</p>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-400">Delivery Delay Prediction</div>
              <div className="mt-2 text-3xl font-extrabold text-amber-400">+{pred.delayPrediction.estimatedDelayMin} min</div>
              <div className="mt-1 text-xs text-white">
                Base Duration: {pred.delayPrediction.baseDurationMin} min · Risk: {pred.delayPrediction.delayRisk}
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-400">Contributing Risk Factors</div>
              <div className="mt-2 space-y-1.5 text-xs">
                {pred.riskPrediction.contributingFactors.map((f: any) => (
                  <div key={f.factor} className="flex justify-between text-slate-300">
                    <span>{f.factor} ({f.weight})</span>
                    <strong>{f.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-sm font-bold text-white">72-Hour Supply Demand Forecast (Water & Food)</h2>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pred.demandForecast}>
                  <XAxis dataKey="horizon" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontSize: '12px' }} />
                  <Bar dataKey="drinkingWaterLiters" name="Water (L)" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="foodPackets" name="Food Packs" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
