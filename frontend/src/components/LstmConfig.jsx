import { Box, Typography, TextField, Grid } from '@mui/material';

export default function LstmConfig({ params, onChange }) {
  const update = (key, value) => onChange({ ...params, [key]: Number(value) });

  return (
    <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
      <Typography variant="subtitle2" gutterBottom>Параметры LSTM</Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TextField label="Количество эпох" type="number" size="small" fullWidth
            inputProps={{ min: 1 }} value={params.epochs} onChange={(e) => update('epochs', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TextField label="Количество нейронов (units)" type="number" size="small" fullWidth
            inputProps={{ min: 1 }} value={params.units} onChange={(e) => update('units', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TextField label="Размер батча" type="number" size="small" fullWidth
            inputProps={{ min: 1 }} value={params.batch_size} onChange={(e) => update('batch_size', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TextField label="Длина последовательности" type="number" size="small" fullWidth
            inputProps={{ min: 1 }} value={params.sequence_length} onChange={(e) => update('sequence_length', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TextField label="Скорость обучения" type="number" size="small" fullWidth
            inputProps={{ min: 0.0001, max: 0.1, step: 0.0001 }} value={params.learning_rate} onChange={(e) => update('learning_rate', e.target.value)} />
        </Grid>
        <Grid size={{ xs: 6, sm: 4 }}>
          <TextField label="Размер тестовой выборки" type="number" size="small" fullWidth
            inputProps={{ min: 0.05, max: 0.5, step: 0.05 }} value={params.test_size} onChange={(e) => update('test_size', e.target.value)} />
        </Grid>
      </Grid>
    </Box>
  );
}
