import { Box, Typography } from '@mui/material';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export default function ForecastChart({ title, dates, actual, predicted }) {
  if (!dates || !actual || !predicted) return null;

  const maxPoints = 500;
  let sampledDates = dates;
  let sampledActual = actual;
  let sampledPredicted = predicted;

  if (dates.length > maxPoints) {
    const step = Math.ceil(dates.length / maxPoints);
    sampledDates = dates.filter((_, i) => i % step === 0);
    sampledActual = actual.filter((_, i) => i % step === 0);
    sampledPredicted = predicted.filter((_, i) => i % step === 0);
  }

  const data = sampledDates.map((date, i) => ({
    date: date.length > 10 ? date.substring(0, 10) : date,
    actual: sampledActual[i],
    predicted: sampledPredicted[i],
  }));

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>{title || 'Прогноз'}</Typography>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="actual" stroke="#1976D2" name="Факт" dot={false} strokeWidth={2} />
          <Line type="monotone" dataKey="predicted" stroke="#F44336" name="Прогноз" dot={false} strokeWidth={2} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}
