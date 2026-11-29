const AppError = require('./AppError');
const numericFields = ['price', 'duration', 'maxGroupSize', 'ratingsAverage', 'ratingsQuantity'];
const fields = ['_id', 'name', 'slug', ...numericFields, 'priceDiscount', 'difficulty', 'summary', 'description', 'startDates', 'guides', 'createdAt', 'updatedAt'];

class APIFeatures {
  constructor(params) {
    this.params = params;
    this.filter = {};
    this.page = this.positiveInteger('page', 1);
    this.limit = Math.min(this.positiveInteger('limit', 20), 100);
    this.skip = (this.page - 1) * this.limit;
    if (!Number.isSafeInteger(this.skip)) throw new AppError('Page is too large', 400);

    // Build MongoDB conditions from allowed fields and operators only.
    if (params.difficulty !== undefined) {
      if (!['easy', 'medium', 'difficult'].includes(params.difficulty)) throw new AppError('Invalid difficulty', 400);
      this.filter.difficulty = params.difficulty;
    }
    for (const field of numericFields) {
      const value = params[field];
      if (value === undefined) continue;
      if (typeof value === 'string') this.filter[field] = this.number(value);
      else {
        const conditions = {};
        for (const [operator, operand] of Object.entries(value)) {
          if (!['gte', 'gt', 'lte', 'lt'].includes(operator)) throw new AppError('Invalid filter operator', 400);
          conditions[`$${operator}`] = this.number(operand);
        }
        this.filter[field] = conditions;
      }
    }
    this.sort = [...this.fieldList('sort', '-createdAt', true), '_id'].join(' ');
    // Exclude __v on full results. Explicit projections use lean results to avoid extra virtuals.
    this.projection = this.fieldList('fields', '').join(' ');
  }

  positiveInteger(key, fallback) {
    const value = this.params[key] === undefined ? fallback : this.number(this.params[key]);
    if (!Number.isSafeInteger(value) || value < 1) throw new AppError(`Invalid ${key}`, 400);
    return value;
  }

  number(value) {
    if (typeof value !== 'string' || !value.trim() || !Number.isFinite(Number(value))) {
      throw new AppError('Expected a number in the query', 400);
    }
    return Number(value);
  }

  fieldList(key, fallback, allowDescending = false) {
    const value = this.params[key] ?? fallback;
    if (!value) return [];
    if (typeof value !== 'string') throw new AppError(`Invalid ${key}`, 400);
    const list = value.split(',');
    if (!list.every((field) => fields.includes(allowDescending ? field.replace(/^-/, '') : field))) {
      throw new AppError(`Invalid ${key} field`, 400);
    }
    return list;
  }

  apply(query) {
    query.sort(this.sort).skip(this.skip).limit(this.limit);
    return this.projection ? query.select(this.projection).lean() : query.select('-__v');
  }
}

module.exports = APIFeatures;
