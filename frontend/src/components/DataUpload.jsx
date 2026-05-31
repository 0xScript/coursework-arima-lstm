import { useRef } from 'react';
import { Box, Button, Typography, Chip } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import StorageIcon from '@mui/icons-material/Storage';
import { uploadDataset } from '../api/client';

export default function DataUpload({ onDatasetSelected, selectedDataset, onError }) {
  const fileInput = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const response = await uploadDataset(file);
      onDatasetSelected(response.data.filename);
    } catch (err) {
      const detail = err.response?.data?.detail || err.message;
      if (onError) onError('Ошибка загрузки: ' + detail);
      else alert('Ошибка загрузки: ' + detail);
    }
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="subtitle2" color="text.secondary" gutterBottom>Загрузка данных</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Button variant="contained" startIcon={<StorageIcon />} onClick={() => onDatasetSelected('energy_consumption.csv')}>
          Использовать датасет по умолчанию
        </Button>
        <Typography variant="body2" color="text.secondary">или</Typography>
        <Button variant="outlined" startIcon={<CloudUploadIcon />} onClick={() => fileInput.current.click()}>
          Загрузить свой CSV
        </Button>
        <input ref={fileInput} type="file" accept=".csv" onChange={handleUpload} style={{ display: 'none' }} />
      </Box>
      {selectedDataset && (
        <Chip label={`Выбран файл: ${selectedDataset}`} color="success" variant="outlined" sx={{ mt: 1.5 }} />
      )}
    </Box>
  );
}
