import { Box, Typography, Grid } from '@mui/material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export default function ComparisonChart({ arimaMetrics, lstmMetrics }) {
  if (!arimaMetrics || !lstmMetrics) return null;

  const errorData = [
    { metric: 'RMSE', ARIMA: arimaMetrics.rmse, LSTM: lstmMetrics.rmse },
    { metric: 'MAE', ARIMA: arimaMetrics.mae, LSTM: lstmMetrics.mae },
  ];

  const r2Data = [
    { metric: 'R\u00B2', ARIMA: arimaMetrics.r2, LSTM: lstmMetrics.r2 },
  ];

  const r2Min = Math.min(0, ...[arimaMetrics.r2, lstmMetrics.r2].filter((v) => v != null));

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>Сравнение моделей</Typography>
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Typography variant="body2" color="text.secondary" align="center" gutterBottom>
            Ошибки прогнозирования (меньше - лучше)
          </Typography>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={errorData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="metric" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="ARIMA" fill="#1976D2" />
              <Bar dataKey="LSTM" fill="#F44336" />
            </BarChart>
          </ResponsiveContainer>
        </Grid>
        <Grid size={{ xs: 12, md: 5 }}>
          <Typography variant="body2" color="text.secondary" align="center" gutterBottom>
            Коэффициент детерминации (больше - лучше)
          </Typography>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={r2Data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="metric" />
              <YAxis domain={[r2Min, 1]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="ARIMA" fill="#1976D2" />
              <Bar dataKey="LSTM" fill="#F44336" />
            </BarChart>
          </ResponsiveContainer>
        </Grid>
      </Grid>
    </Box>
  );
}
