import { Box, Typography, ToggleButtonGroup, ToggleButton } from '@mui/material';

export default function ModelSelector({ modelType, onChange, disabled }) {
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>Выбор модели</Typography>
      <ToggleButtonGroup value={modelType} exclusive onChange={(_, v) => v && onChange(v)} color="primary" disabled={disabled}>
        <ToggleButton value="arima">ARIMA</ToggleButton>
        <ToggleButton value="lstm">LSTM</ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
}
