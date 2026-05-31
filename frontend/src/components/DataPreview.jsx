import { useEffect, useState } from 'react';
import {
  Box, Typography, FormControl, InputLabel, Select, MenuItem,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  CircularProgress
} from '@mui/material';
import { getPreview, getColumns } from '../api/client';

export default function DataPreview({ dataset, targetColumn, onTargetChange }) {
  const [preview, setPreview] = useState(null);
  const [columns, setColumns] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!dataset) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([getPreview(dataset), getColumns(dataset)])
      .then(([previewRes, colsRes]) => {
        if (cancelled) return;
        setPreview(previewRes.data);
        const numericCols = colsRes.data.columns || [];
        setColumns(numericCols);
        if (previewRes.data.stats) setStats(previewRes.data.stats);
      })
      .catch((err) => {
        if (!cancelled) console.error('DataPreview error:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dataset]);

  if (!dataset) return null;
  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;
  if (!preview) return null;

  const rows = preview.first_rows || [];
  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <Box>
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>Предпросмотр данных</Typography>

      <FormControl size="small" sx={{ minWidth: 250, mb: 2 }}>
        <InputLabel>Целевой столбец</InputLabel>
        <Select value={targetColumn || ''} label="Целевой столбец" onChange={(e) => onTargetChange(e.target.value)}>
          {columns.map((col) => <MenuItem key={col} value={col}>{col}</MenuItem>)}
        </Select>
      </FormControl>

      <TableContainer sx={{ maxHeight: 350, mb: 2 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              {headers.map((h) => <TableCell key={h} sx={{ fontWeight: 600 }}>{h}</TableCell>)}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={i} hover>
                {headers.map((h) => <TableCell key={h}>{row[h]}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {stats && targetColumn && stats[targetColumn] && (
        <Box>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Статистика: {targetColumn}
          </Typography>
          <Table size="small" sx={{ width: 'auto' }}>
            <TableBody>
              {Object.entries(stats[targetColumn]).map(([key, val]) => (
                <TableRow key={key}>
                  <TableCell sx={{ fontWeight: 500, color: 'text.secondary' }}>{key}</TableCell>
                  <TableCell>{typeof val === 'number' ? val.toFixed(4) : val}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
    </Box>
  );
}
