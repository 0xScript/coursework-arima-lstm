import { Box, Typography, TextField, Grid } from '@mui/material';

export default function ArimaConfig({ params, onChange }) {
  const update = (key, value) => onChange({ ...params, [key]: Number(value) });

  return (
    <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
      <Typography variant="subtitle2" gutterBottom>Параметры ARIMA</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <TextField label="Порядок авторегрессии (p)" type="number" size="small" fullWidth
            inputProps={{ min: 0 }} value={params.p} onChange={(e) => update('p', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <TextField label="Порядок дифференцирования (d)" type="number" size="small" fullWidth
            inputProps={{ min: 0 }} value={params.d} onChange={(e) => update('d', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <TextField label="Порядок скользящего среднего (q)" type="number" size="small" fullWidth
            inputProps={{ min: 0 }} value={params.q} onChange={(e) => update('q', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <TextField label="Размер тестовой выборки" type="number" size="small" fullWidth
            inputProps={{ min: 0.05, max: 0.5, step: 0.05 }} value={params.test_size} onChange={(e) => update('test_size', e.target.value)} />
        </Grid>
      </Grid>
    </Box>
  );
}
