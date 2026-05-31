import { useState } from 'react';
import { Container, Paper, Typography, Alert, Button, Box, CircularProgress, Snackbar } from '@mui/material';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import Header from './components/Header';
import DataUpload from './components/DataUpload';
import DataPreview from './components/DataPreview';
import ModelSelector from './components/ModelSelector';
import ArimaConfig from './components/ArimaConfig';
import LstmConfig from './components/LstmConfig';
import TrainButton from './components/TrainButton';
import ForecastChart from './components/ForecastChart';
import MetricsTable from './components/MetricsTable';
import ComparisonChart from './components/ComparisonChart';
import { trainModelStream, recommendParams } from './api/client';

function App() {
  const [selectedDataset, setSelectedDataset] = useState(null);
  const [targetColumn, setTargetColumn] = useState(null);
  const [modelType, setModelType] = useState('arima');
  const [arimaParams, setArimaParams] = useState({ p: 5, d: 1, q: 0, val_size: 0.15, test_size: 0.15 });
  const [lstmParams, setLstmParams] = useState({
    units: 50, epochs: 50, batch_size: 32,
    sequence_length: 60, learning_rate: 0.001, val_size: 0.15, test_size: 0.15,
  });
  const [arimaResults, setArimaResults] = useState(null);
  const [lstmResults, setLstmResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(null);
  const [tuning, setTuning] = useState(false);
  const [tuneMessage, setTuneMessage] = useState(null);

  const handleDatasetChange = (ds) => {
    setSelectedDataset(ds);
    setTargetColumn(null);
    setArimaResults(null);
    setLstmResults(null);
  };

  const handleTargetChange = (col) => {
    setTargetColumn(col);
    setArimaResults(null);
    setLstmResults(null);
  };

  const handleTrain = async () => {
    if (!selectedDataset || !targetColumn) return;
    setLoading(true);
    setError(null);
    setProgress(null);
    const params = modelType === 'arima' ? arimaParams : lstmParams;
    try {
      const result = await trainModelStream(
        { dataset: selectedDataset, target_column: targetColumn, model_type: modelType, params },
        (prog) => setProgress(prog),
      );
      if (result) {
        if (modelType === 'arima') setArimaResults(result);
        else setLstmResults(result);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setProgress(null);
    }
  };

  const handleAutoTune = async () => {
    if (!selectedDataset || !targetColumn) return;
    setTuning(true);
    setError(null);
    try {
      const { data } = await recommendParams(selectedDataset, targetColumn);
      setArimaParams((p) => ({
        ...p,
        p: data.arima.p, d: data.arima.d, q: data.arima.q,
        val_size: data.split.val_size, test_size: data.split.test_size,
      }));
      setLstmParams((p) => ({
        ...p,
        sequence_length: data.lstm.sequence_length,
        units: data.lstm.units,
        epochs: data.lstm.epochs,
        batch_size: data.lstm.batch_size,
        learning_rate: data.lstm.learning_rate,
        val_size: data.split.val_size, test_size: data.split.test_size,
      }));
      const a = data.arima;
      const l = data.lstm;
      setTuneMessage(
        `Подобрано за ${data.elapsed_seconds} с. ` +
        `ARIMA(${a.p},${a.d},${a.q}); LSTM seq_length=${l.sequence_length}; ` +
        `split ${Math.round((1 - data.split.val_size - data.split.test_size) * 100)}/` +
        `${Math.round(data.split.val_size * 100)}/${Math.round(data.split.test_size * 100)}.`
      );
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Автоподбор не удался');
    } finally {
      setTuning(false);
    }
  };

  const currentResults = modelType === 'arima' ? arimaResults : lstmResults;

  const sameTestWindow = Boolean(
    arimaResults && lstmResults
    && arimaResults.dates.length === lstmResults.dates.length
    && arimaResults.dates[0] === lstmResults.dates[0]
    && arimaResults.dates[arimaResults.dates.length - 1] === lstmResults.dates[lstmResults.dates.length - 1]
  );

  return (
    <>
      <Header />
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" color="primary" gutterBottom>Данные</Typography>
          <DataUpload
            onDatasetSelected={handleDatasetChange}
            selectedDataset={selectedDataset}
            onError={setError}
          />
          <DataPreview
            dataset={selectedDataset}
            targetColumn={targetColumn}
            onTargetChange={handleTargetChange}
          />
        </Paper>

        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" color="primary" gutterBottom>Модель</Typography>
          <ModelSelector modelType={modelType} onChange={setModelType} disabled={loading || tuning} />
          {modelType === 'arima'
            ? <ArimaConfig params={arimaParams} onChange={setArimaParams} />
            : <LstmConfig params={lstmParams} onChange={setLstmParams} />}
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <Button
              variant="outlined"
              color="primary"
              size="small"
              startIcon={tuning ? <CircularProgress size={16} /> : <AutoFixHighIcon />}
              onClick={handleAutoTune}
              disabled={!selectedDataset || !targetColumn || tuning || loading}
            >
              {tuning ? 'Анализ данных...' : 'Автоподбор параметров'}
            </Button>
          </Box>
          <TrainButton onClick={handleTrain} loading={loading} disabled={!selectedDataset || !targetColumn || tuning} progress={progress} />
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </Paper>
        <Snackbar
          open={Boolean(tuneMessage)}
          autoHideDuration={6000}
          onClose={() => setTuneMessage(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          message={tuneMessage}
        />

        {currentResults && (
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" color="primary" gutterBottom>Результаты</Typography>
            <ForecastChart
              title={`Прогноз - ${modelType.toUpperCase()}`}
              dates={currentResults.dates}
              actual={currentResults.actual}
              predicted={currentResults.predicted}
            />
            <MetricsTable title={`Метрики - ${modelType.toUpperCase()}`} metrics={currentResults.metrics} />
          </Paper>
        )}

        {sameTestWindow && (
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" color="primary" gutterBottom>Сравнение моделей</Typography>
            <ComparisonChart arimaMetrics={arimaResults.metrics} lstmMetrics={lstmResults.metrics} />
          </Paper>
        )}
        {arimaResults && lstmResults && !sameTestWindow && (
          <Alert severity="info" sx={{ mb: 3 }}>
            Модели обучены на разных тестовых выборках — сравнение скрыто, метрики несопоставимы.
            Переобучите обе модели с одинаковыми val_size/test_size.
          </Alert>
        )}
      </Container>
    </>
  );
}

export default App;
