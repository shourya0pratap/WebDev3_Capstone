import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { apiMessage } from '../api/axios';

export default function Tours() {
  const [difficulty, setDifficulty] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const limit = 6;

  useEffect(() => {
    const controller = new AbortController();
    setResult(null);
    setError('');
    api.get('/tours', {
      params: { sort, page, limit, ...(difficulty && { difficulty }) },
      signal: controller.signal,
    }).then(({ data }) => setResult(data.data)).catch((failure) => {
      if (!controller.signal.aborted) setError(apiMessage(failure));
    });
    return () => controller.abort();
  }, [difficulty, sort, page]);

  return (
    <>
      <h1 className="catalog-heading">Explore tours</h1>
      <p className="catalog-subtitle">Curated treks, rides, and walks across India</p>
      <div className="row filters">
        <label>Difficulty
          <select value={difficulty} onChange={(event) => { setDifficulty(event.target.value); setPage(1); }}>
            <option value="">All levels</option><option>easy</option><option>medium</option><option>difficult</option>
          </select>
        </label>
        <label>Sort by
          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
            <option value="-createdAt">Newest</option><option value="price">Lowest price</option>
            <option value="-price">Highest price</option><option value="-ratingsAverage">Highest rated</option>
          </select>
        </label>
        {result && <p className="result-count" role="status">Showing {result.tours.length} of {result.total} tours</p>}
      </div>
      {error && <p role="alert">{error}</p>}
      {!error && !result && <p role="status">Loading tours…</p>}
      {result && (
        <>
          {!result.tours.length && <p>No tours found.</p>}
          <div className="cards">
            {result.tours.map((tour) => (
              <article key={tour._id}>
                <Link className="tour-card" to={`/tours/${tour._id}`} aria-labelledby={`tour-title-${tour._id}`}>
                  <h2 id={`tour-title-${tour._id}`}>{tour.name}</h2>
                  {tour.summary && <p className="tour-summary">{tour.summary}</p>}
                  <div className="tour-facts">
                    <span className={`difficulty difficulty--${tour.difficulty}`}>{tour.difficulty}</span>
                    <span className="tour-duration">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
                        <circle cx="8" cy="8" r="6" />
                        <path d="M8 4.5V8l2 1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      {tour.duration} {tour.duration === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                  <p className="tour-meta">
                    <strong>₹{tour.price.toLocaleString('en-IN')}</strong>
                    <span className="tour-arrow" aria-hidden="true">→</span>
                  </p>
                </Link>
              </article>
            ))}
          </div>
          <div className="row pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page}</span>
            <button disabled={page * limit >= result.total} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </>
  );
}
