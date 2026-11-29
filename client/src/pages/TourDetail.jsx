import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { apiMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function TourDetail() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [tour, setTour] = useState(null);
  const [error, setError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setTour(null);
    setError('');
    setReviewError('');
    api.get(`/tours/${id}`, { signal: controller.signal }).then(({ data }) => setTour(data.data.tour)).catch((failure) => {
      if (!controller.signal.aborted) setError(apiMessage(failure));
    });
    return () => controller.abort();
  }, [id]);

  async function addReview(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    setBusy(true);
    setReviewError('');
    try {
      await api.post(`/tours/${id}/reviews`, { text: fields.get('text'), rating: Number(fields.get('rating')) });
      form.reset();
      const { data } = await api.get(`/tours/${id}`);
      setTour((current) => current?._id === id ? data.data.tour : current);
    } catch (failure) {
      setReviewError(apiMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p role="alert">{error}</p>;
  if (!tour || tour._id !== id) return <p role="status">Loading tour…</p>;

  return (
    <>
      <div className="detail-heading">
        <Link to="/">All tours</Link>
        <h1>{tour.name}</h1>
        <p className="tour-meta">
          <span>{tour.difficulty} · {tour.duration} {tour.duration === 1 ? 'day' : 'days'}</span>
          <strong>₹{tour.price.toLocaleString('en-IN')}</strong>
        </p>
        {tour.summary && <p>{tour.summary}</p>}
        {tour.description && <p>{tour.description}</p>}
        {tour.guides?.length > 0 && <p>Guides: {tour.guides.filter(Boolean).map((guide) => guide.name).join(', ')}</p>}
      </div>
      <section className="review-section">
        <h2>Reviews</h2>
        {tour.ratingsQuantity > 0 && <p>{tour.ratingsAverage} / 5 from {tour.ratingsQuantity} reviews</p>}
        {!tour.reviews.length && <p>No reviews yet.</p>}
        {tour.reviews.map((review) => (
          <article key={review._id}>
            <strong>{review.user?.name || 'Traveller'} · {review.rating} / 5</strong>
            <p>{review.text}</p>
          </article>
        ))}
        {!loading && !user && <p><Link to="/login" state={{ from: `/tours/${id}` }}>Sign in</Link> to add a review.</p>}
        {user?.role === 'user' && (
          <form onSubmit={addReview}>
            <h3>Add a review</h3>
            <label>Rating <input name="rating" type="number" min="1" max="5" required /></label>
            <label>Review <textarea name="text" maxLength="500" required /></label>
            <button disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button>
          </form>
        )}
        {reviewError && <p role="alert">{reviewError}</p>}
      </section>
    </>
  );
}

