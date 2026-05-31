import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from '@mui/material';

export default function MetricsTable({ title, metrics }) {
  if (!metrics) return null;

  const rows = [
    { label: 'RMSE', value: metrics.rmse },
    { label: 'MAE', value: metrics.mae },
    { label: 'R\u00B2', value: metrics.r2 },
  ];

  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="subtitle1" fontWeight={600} gutterBottom>{title || 'Метрики'}</Typography>
      <TableContainer sx={{ maxWidth: 400 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 600 }}>Метрика</TableCell>
              <TableCell sx={{ fontWeight: 600 }}>Значение</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.label} hover>
                <TableCell>{row.label}</TableCell>
                <TableCell>{row.value != null ? row.value.toFixed(4) : '\u2014'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
