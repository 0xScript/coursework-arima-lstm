import { AppBar, Toolbar, Typography } from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline';

export default function Header() {
  return (
    <AppBar position="static" sx={{ mb: 3 }}>
      <Toolbar sx={{ flexDirection: 'column', py: 2 }}>
        <Typography variant="h5" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TimelineIcon /> Прогнозирование временных рядов
        </Typography>
        <Typography variant="subtitle1" sx={{ opacity: 0.85 }}>ARIMA vs LSTM</Typography>
      </Toolbar>
    </AppBar>
  );
}
