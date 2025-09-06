import React, { useState } from 'react';

const App: React.FC = () => {
  const [query, setQuery] = useState<string>('');
  const [response, setResponse] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<string>('');

  const handleResearch = async () => {
    setLoading(true);
    setResponse('');
    setScreenshot(null);
    setUrl(null);
    setExplanation('');
    try {
      const res = await fetch('http://localhost:3001/api/research', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      setResponse(data.message);
      if (data.screenshot) {
        setScreenshot(data.screenshot);
      }
      if (data.url) {
        setUrl(data.url);
      }
    } catch (error: unknown) {
      if (error instanceof Error) {
        setResponse(`Error: ${error.message}`);
      } else {
        setResponse(`An unknown error occurred`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleExplain = async () => {
    if (!screenshot) return;
    setLoading(true);
    setExplanation('');
    try {
      const res = await fetch('http://localhost:3001/api/explain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ screenshot, query }),
      });
      const data = await res.json();
      setExplanation(data.message);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setExplanation(`Error: ${error.message}`);
      } else {
        setExplanation(`An unknown error occurred`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '10px', width: '300px' }}>
      <h1>Guardian Angel</h1>
      <p>Your web guide is here to help!</p>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g., how to book a flight"
        style={{ width: '100%', padding: '8px', marginBottom: '10px' }}
      />
      <button
        onClick={handleResearch}
        disabled={loading}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: loading ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '5px',
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? 'Researching...' : 'Start Research'}
      </button>
      {response && <p style={{ marginTop: '10px' }}>{response}</p>}
      {url && (
        <p style={{ marginTop: '10px' }}>
          Navigated to: <a href={url} target="_blank" rel="noopener noreferrer">{url}</a>
        </p>
      )}
      {screenshot && (
        <div style={{ marginTop: '10px' }}>
          <h3>Screenshot:</h3>
          <img src={screenshot} alt="Webpage Screenshot" style={{ maxWidth: '100%', height: 'auto' }} />
          <button
            onClick={handleExplain}
            disabled={loading}
            style={{
              width: '100%',
              padding: '10px',
              marginTop: '10px',
              backgroundColor: loading ? '#ccc' : '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            {loading ? 'Explaining...' : 'Explain Screenshot'}
          </button>
        </div>
      )}
      {explanation && <p style={{ marginTop: '10px' }}>{explanation}</p>}
    </div>
  );
};

export default App;
