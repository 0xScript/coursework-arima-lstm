import { Box, Button, LinearProgress, Typography, Stack } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';

function formatTime(seconds) {
  if (seconds == null || seconds < 0) return '--';
  if (seconds < 60) return `${Math.round(seconds)} сек`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m} мин ${s} сек`;
}

export default function TrainButton({ onClick, loading, disabled, progress }) {
  const pct = progress && progress.total_epochs > 1
    ? Math.round((progress.epoch / progress.total_epochs) * 100)
    : null;

  return (
    <Box sx={{ mt: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <Button
          variant="contained"
          color="success"
          size="large"
          onClick={onClick}
          disabled={disabled || loading}
          startIcon={<PlayArrowIcon />}
          sx={{ px: 5, py: 1.5, fontWeight: 600 }}
        >
          {loading ? 'Обучение...' : 'Обучить модель'}
        </Button>
      </Box>

      {loading && progress && pct !== null && (
        <Box sx={{ mt: 2, maxWidth: 500, mx: 'auto' }}>
          <LinearProgress variant="determinate" value={pct} sx={{ height: 8, borderRadius: 4 }} />
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}>
            <Typography variant="caption" color="text.secondary">
              {progress.label || 'Эпоха'} {progress.epoch}/{progress.total_epochs}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Осталось: {formatTime(progress.remaining_seconds)}
            </Typography>
          </Stack>
        </Box>
      )}

      {loading && progress && pct === null && (
        <Box sx={{ mt: 2, maxWidth: 500, mx: 'auto' }}>
          <LinearProgress />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block', textAlign: 'center' }}>
            {progress.message || 'Обучение...'}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
