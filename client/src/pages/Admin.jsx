import { useEffect, useState } from 'react';
import api, { apiMessage } from '../api/axios';

export default function Admin() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const limit = 10;

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    Promise.all([
      api.get('/tours/stats', { signal: controller.signal }),
      api.get('/tours', { params: { page, limit }, signal: controller.signal }),
    ]).then(([stats, tours]) => {
      if (page > 1 && !tours.data.data.tours.length) setPage(page - 1);
      else setResult({ stats: stats.data.data.stats, ...tours.data.data });
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(apiMessage(failure));
    });
    return () => controller.abort();
  }, [page, revision]);

  async function createTour(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true);
    setActionError('');
    try {
      await api.post('/tours', { ...values, price: Number(values.price), duration: Number(values.duration) });
      form.reset();
      setPage(1);
      setRevision((previous) => previous + 1);
    } catch (failure) {
      setActionError(apiMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  async function deleteTour(tour) {
    if (!window.confirm(`Delete ${tour.name}?`)) return;
    setBusy(true);
    setActionError('');
    try {
      await api.delete(`/tours/${tour._id}`);
      setRevision((previous) => previous + 1);
    } catch (failure) {
      setActionError(apiMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Manage tours</h1>
      <h2>Create a tour</h2>
      <form onSubmit={createTour}>
        <label>Name <input name="name" minLength="5" maxLength="60" required /></label>
        <label>Difficulty <select name="difficulty"><option>easy</option><option>medium</option><option>difficult</option></select></label>
        <label>Price (₹) <input name="price" type="number" min="0" step="0.01" required /></label>
        <label>Duration (days) <input name="duration" type="number" min="1" required /></label>
        <label>Summary <textarea name="summary" /></label>
        <button disabled={busy}>Create tour</button>
      </form>
      {busy && <p role="status">Saving changes…</p>}
      {actionError && <p role="alert">{actionError}</p>}
      {error && <p role="alert">{error}</p>}
      {!result && !error && <p role="status">Loading tour data…</p>}
      {result && (
        <>
          <h2>Stats by difficulty</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Difficulty</th><th>Tours</th><th>Avg price</th><th>Min price</th><th>Max price</th><th>Avg rating</th></tr></thead>
              <tbody>{result.stats.map((row) => (
                <tr key={row._id}><th scope="row">{row._id}</th><td>{row.count}</td><td>{row.avgPrice.toFixed(2)}</td>
                  <td>{row.minPrice}</td><td>{row.maxPrice}</td><td>{row.avgRating.toFixed(1)}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <h2>All tours</h2>
          {!result.tours.length && <p>No tours yet.</p>}
          <ul>{result.tours.map((tour) => (
            <li key={tour._id}>{tour.name} <button disabled={busy} onClick={() => deleteTour(tour)}>Delete</button></li>
          ))}</ul>
          <div className="row">
            <button disabled={busy || page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page}</span>
            <button disabled={busy || page * limit >= result.total} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </>
  );
}
