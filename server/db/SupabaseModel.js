import {
  generateId,
  getDbMode,
  getLocalTable,
  getSupabaseClient,
  persistLocalStore,
} from '../config/db.js';

const MODEL_REGISTRY = new Map();

function clone(val) {
  return val === undefined ? undefined : JSON.parse(JSON.stringify(val));
}

function getByPath(obj, pathStr) {
  if (!obj || !pathStr) return undefined;
  const parts = pathStr.split('.');
  let cur = obj;
  for (const p of parts) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[p];
  }
  return cur;
}

function setByPath(obj, pathStr, value) {
  const parts = pathStr.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (!cur[k] || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  cur[parts[parts.length - 1]] = value;
}

function scalarMatch(val, cond) {
  if (cond instanceof RegExp) {
    return typeof val === 'string' && cond.test(val);
  }
  if (cond instanceof Date) {
    return new Date(val).getTime() === cond.getTime();
  }
  if (val instanceof Date) {
    return val.getTime() === new Date(cond).getTime();
  }
  if (cond === null || cond === undefined) {
    return val === null || val === undefined;
  }
  if (typeof cond === 'object' && !Array.isArray(cond)) {
    return matchOperators(val, cond);
  }
  return String(val) === String(cond) && typeof val === typeof cond
    ? true
    : val === cond || (val != null && cond != null && String(val) === String(cond));
}

function matchOperators(val, ops) {
  const keys = Object.keys(ops);
  for (const op of keys) {
    const target = ops[op];
    if (op === '$ne') {
      if (Array.isArray(val)) {
        if (val.some((v) => scalarMatch(v, target))) return false;
      } else if (scalarMatch(val, target)) {
        return false;
      }
    } else if (op === '$in') {
      const list = Array.isArray(target) ? target : [];
      if (Array.isArray(val)) {
        if (!val.some((v) => list.some((t) => scalarMatch(v, t)))) return false;
      } else if (!list.some((t) => scalarMatch(val, t))) {
        return false;
      }
    } else if (op === '$nin') {
      const list = Array.isArray(target) ? target : [];
      if (Array.isArray(val)) {
        if (val.some((v) => list.some((t) => scalarMatch(v, t)))) return false;
      } else if (list.some((t) => scalarMatch(val, t))) {
        return false;
      }
    } else if (op === '$gt' || op === '$gte' || op === '$lt' || op === '$lte') {
      const a = val instanceof Date || (typeof val === 'string' && !Number.isNaN(Date.parse(val)) && target instanceof Date)
        ? new Date(val).getTime()
        : val;
      const b = target instanceof Date ? target.getTime() : target;
      if (a === null || a === undefined) return false;
      if (op === '$gt' && !(a > b)) return false;
      if (op === '$gte' && !(a >= b)) return false;
      if (op === '$lt' && !(a < b)) return false;
      if (op === '$lte' && !(a <= b)) return false;
    } else if (op === '$regex') {
      const rx = target instanceof RegExp ? target : new RegExp(target, ops.$options || '');
      if (Array.isArray(val)) {
        if (!val.some((v) => typeof v === 'string' && rx.test(v))) return false;
      } else if (typeof val !== 'string' || !rx.test(val)) {
        return false;
      }
    } else if (op === '$options') {
      // handled with $regex
    } else if (op === '$not') {
      if (target && typeof target === 'object' && target.$elemMatch) {
        const matched = Array.isArray(val) && val.some((el) => matchesFilter(el, target.$elemMatch));
        if (matched) return false;
      } else if (scalarMatch(val, target)) {
        return false;
      }
    } else if (op === '$elemMatch') {
      if (!Array.isArray(val) || !val.some((el) => matchesFilter(el, target))) return false;
    }
  }
  return true;
}

export function matchesFilter(doc, filter = {}) {
  if (!filter || Object.keys(filter).length === 0) return true;

  for (const [key, cond] of Object.entries(filter)) {
    if (key === '$or') {
      const arr = Array.isArray(cond) ? cond : [];
      if (!arr.some((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }
    if (key === '$and') {
      const arr = Array.isArray(cond) ? cond : [];
      if (!arr.every((sub) => matchesFilter(doc, sub))) return false;
      continue;
    }

    const val = getByPath(doc, key);
    if (cond && typeof cond === 'object' && !(cond instanceof RegExp) && !(cond instanceof Date) && !Array.isArray(cond)) {
      if (!matchOperators(val, cond)) return false;
    } else if (Array.isArray(val)) {
      if (!val.some((el) => scalarMatch(el, cond))) return false;
    } else {
      if (!scalarMatch(val, cond)) return false;
    }
  }
  return true;
}

function applyUpdate(doc, update = {}, options = {}) {
  const next = clone(doc);
  const operatorKeys = Object.keys(update).filter((k) => k.startsWith('$'));

  if (operatorKeys.length === 0) {
    for (const [k, v] of Object.entries(update)) {
      if (k === '_id' || k === 'id') continue;
      setByPath(next, k, clone(v));
    }
  } else {
    if (update.$set) {
      for (const [k, v] of Object.entries(update.$set)) {
        if (k.includes('.$[') && options.arrayFilters?.length) {
          // Support pattern like 'inventory.heldSeats.$[elem].expiresAt'
          const m = k.match(/^(.+)\.\$\[([^\]]+)\]\.(.+)$/);
          if (m) {
            const [, arrPath, alias, fieldName] = m;
            const arr = getByPath(next, arrPath);
            if (Array.isArray(arr)) {
              const filterObj = {};
              for (const af of options.arrayFilters) {
                for (const [fk, fv] of Object.entries(af)) {
                  if (fk.startsWith(`${alias}.`)) {
                    filterObj[fk.slice(alias.length + 1)] = fv;
                  }
                }
              }
              for (const item of arr) {
                if (matchesFilter(item, filterObj)) {
                  setByPath(item, fieldName, clone(v));
                }
              }
            }
            continue;
          }
        }
        setByPath(next, k, clone(v));
      }
    }

    if (update.$inc) {
      for (const [k, delta] of Object.entries(update.$inc)) {
        const cur = Number(getByPath(next, k) || 0);
        setByPath(next, k, cur + Number(delta));
      }
    }

    if (update.$push) {
      for (const [k, val] of Object.entries(update.$push)) {
        const arr = getByPath(next, k);
        const list = Array.isArray(arr) ? arr : [];
        if (val && typeof val === 'object' && Array.isArray(val.$each)) {
          list.push(...clone(val.$each));
        } else {
          list.push(clone(val));
        }
        setByPath(next, k, list);
      }
    }

    if (update.$addToSet) {
      for (const [k, val] of Object.entries(update.$addToSet)) {
        const arr = getByPath(next, k);
        const list = Array.isArray(arr) ? arr : [];
        const items = val && typeof val === 'object' && Array.isArray(val.$each) ? val.$each : [val];
        for (const item of items) {
          if (!list.some((existing) => scalarMatch(existing, item))) {
            list.push(clone(item));
          }
        }
        setByPath(next, k, list);
      }
    }

    if (update.$pull) {
      for (const [k, cond] of Object.entries(update.$pull)) {
        const arr = getByPath(next, k);
        if (Array.isArray(arr)) {
          const filtered = arr.filter((el) => {
            if (cond && typeof cond === 'object' && !(cond instanceof RegExp)) {
              if (cond.$in) {
                return !cond.$in.some((t) => scalarMatch(el, t));
              }
              return !matchesFilter(el, cond);
            }
            return !scalarMatch(el, cond);
          });
          setByPath(next, k, filtered);
        }
      }
    }
  }

  next.updatedAt = new Date().toISOString();
  return next;
}

function applySelect(doc, selectStr) {
  if (!selectStr || !doc) return doc;
  const tokens = selectStr.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return doc;
  const exclude = tokens.filter((t) => t.startsWith('-')).map((t) => t.slice(1));
  const include = tokens.filter((t) => !t.startsWith('-'));

  const out = clone(doc);
  if (include.length > 0) {
    const picked = { _id: out._id };
    for (const f of include) {
      if (out[f] !== undefined) picked[f] = out[f];
    }
    return picked;
  }
  for (const f of exclude) {
    delete out[f];
  }
  return out;
}

function sortDocs(docs, sortSpec) {
  if (!sortSpec || typeof sortSpec !== 'object') return docs;
  const entries = Object.entries(sortSpec);
  if (!entries.length) return docs;
  return [...docs].sort((a, b) => {
    for (const [field, dir] of entries) {
      const av = getByPath(a, field);
      const bv = getByPath(b, field);
      if (av === bv) continue;
      if (av === undefined || av === null) return 1;
      if (bv === undefined || bv === null) return -1;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      if (cmp !== 0) return dir < 0 ? -cmp : cmp;
    }
    return 0;
  });
}

async function resolvePopulates(docs, populateSpecs, modelRefs) {
  if (!populateSpecs.length || !docs.length) return docs;

  for (const spec of populateSpecs) {
    const pathName = typeof spec === 'string' ? spec : spec.path;
    const select = typeof spec === 'string' ? spec : spec.select;
    const nested = typeof spec === 'object' ? spec.populate : null;
    const targetModelName = (typeof spec === 'object' && spec.model) || modelRefs[pathName];
    const targetModel = MODEL_REGISTRY.get(targetModelName);
    if (!targetModel) continue;

    // Collect distinct IDs
    const ids = new Set();
    for (const d of docs) {
      const val = getByPath(d, pathName);
      if (Array.isArray(val)) {
        for (const item of val) {
          const id = typeof item === 'object' && item?._id ? item._id : item;
          if (id) ids.add(String(id));
        }
      } else if (val) {
        const id = typeof val === 'object' && val?._id ? val._id : val;
        if (id) ids.add(String(id));
      }
    }
    if (ids.size === 0) continue;

    const refDocs = await targetModel.find({ _id: { $in: [...ids] } });
    if (nested) {
      const nestedArr = Array.isArray(nested) ? nested : [nested];
      await resolvePopulates(refDocs, nestedArr, targetModel.refs);
    }

    const refMap = new Map(
      refDocs.map((r) => [
        String(r._id),
        select && typeof spec === 'object' && spec.select ? applySelect(r.toObject(), spec.select) : r.toObject(),
      ])
    );

    for (const d of docs) {
      const val = getByPath(d, pathName);
      if (Array.isArray(val)) {
        setByPath(
          d,
          pathName,
          val
            .map((item) => {
              const id = typeof item === 'object' && item?._id ? item._id : item;
              return refMap.get(String(id)) || item;
            })
            .filter(Boolean)
        );
      } else if (val) {
        const id = typeof val === 'object' && val?._id ? val._id : val;
        if (refMap.has(String(id))) {
          setByPath(d, pathName, refMap.get(String(id)));
        }
      }
    }
  }
  return docs;
}

class QueryBuilder {
  constructor(model, mode, filter) {
    this.model = model;
    this.mode = mode; // 'many' | 'one'
    this.filter = filter || {};
    this._sort = null;
    this._limit = null;
    this._select = null;
    this._populates = [];
  }

  sort(spec) {
    this._sort = spec;
    return this;
  }

  limit(n) {
    this._limit = Number(n);
    return this;
  }

  select(str) {
    this._select = str;
    return this;
  }

  populate(pathOrObj, selectStr) {
    if (typeof pathOrObj === 'string') {
      this._populates.push({ path: pathOrObj, select: selectStr });
    } else if (Array.isArray(pathOrObj)) {
      this._populates.push(...pathOrObj);
    } else if (pathOrObj && typeof pathOrObj === 'object') {
      this._populates.push(pathOrObj);
    }
    return this;
  }

  async exec() {
    const rawDocs = await this.model._fetchAllMatching(this.filter);
    let results = sortDocs(rawDocs, this._sort);
    if (this._limit && this._limit > 0) {
      results = results.slice(0, this._limit);
    }
    if (this._select) {
      results = results.map((d) => this.model._wrap(applySelect(d, this._select)));
    } else {
      results = results.map((d) => this.model._wrap(d));
    }
    if (this._populates.length > 0) {
      await resolvePopulates(results, this._populates, this.model.refs);
    }
    return this.mode === 'one' ? results[0] || null : results;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

export function createSupabaseModel({
  name,
  table,
  refs = {},
  extractRow = () => ({}),
  applyDefaults = (d) => d,
}) {
  const model = {
    name,
    table,
    refs,

    _wrap(raw) {
      if (!raw) return null;
      const obj = clone(raw);
      Object.defineProperty(obj, 'save', {
        enumerable: false,
        configurable: true,
        value: async () => {
          const updated = await model._upsertRow(obj);
          Object.assign(obj, updated);
          return obj;
        },
      });
      Object.defineProperty(obj, 'toObject', {
        enumerable: false,
        configurable: true,
        value: () => clone(obj),
      });
      return obj;
    },

    _buildRow(doc) {
      const now = new Date().toISOString();
      const normalized = applyDefaults(clone(doc));
      const id = String(normalized._id || normalized.id || generateId());
      normalized._id = id;
      delete normalized.id;
      if (!normalized.createdAt) normalized.createdAt = now;
      normalized.updatedAt = now;

      return {
        id,
        ...extractRow(normalized),
        data: normalized,
        created_at: normalized.createdAt,
        updated_at: normalized.updatedAt,
      };
    },

    async _fetchAllRaw() {
      const mode = getDbMode();
      if (mode === 'supabase') {
        const client = getSupabaseClient();
        const { data, error } = await client.from(table).select('id, data');
        if (error) throw new Error(`[Supabase:${table}] ${error.message}`);
        return (data || []).map((r) => ({ ...r.data, _id: r.id }));
      }
      if (mode === 'local-dev-store') {
        return getLocalTable(table).map((r) => clone({ ...r.data, _id: r.id }));
      }
      throw new Error('Database not connected');
    },

    async _fetchAllMatching(filter) {
      const all = await this._fetchAllRaw();
      return all.filter((doc) => matchesFilter(doc, filter));
    },

    async _upsertRow(doc) {
      const row = this._buildRow(doc);
      const mode = getDbMode();
      if (mode === 'supabase') {
        const client = getSupabaseClient();
        const { data, error } = await client
          .from(table)
          .upsert(row, { onConflict: 'id' })
          .select('id, data')
          .single();
        if (error) throw new Error(`[Supabase:${table}] ${error.message}`);
        return { ...data.data, _id: data.id };
      }
      const rows = getLocalTable(table);
      const idx = rows.findIndex((r) => r.id === row.id);
      if (idx >= 0) rows[idx] = row;
      else rows.push(row);
      persistLocalStore();
      return clone(row.data);
    },

    find(filter = {}) {
      return new QueryBuilder(this, 'many', filter);
    },

    findOne(filter = {}) {
      return new QueryBuilder(this, 'one', filter);
    },

    findById(id) {
      if (!id) return new QueryBuilder(this, 'one', { _id: '__none__' });
      return new QueryBuilder(this, 'one', { _id: String(id) });
    },

    async countDocuments(filter = {}) {
      const matches = await this._fetchAllMatching(filter);
      return matches.length;
    },

    async create(input) {
      if (Array.isArray(input)) {
        const rows = input.map((item) => this._buildRow(item));
        if (!rows.length) return [];
        const mode = getDbMode();
        if (mode === 'supabase') {
          const client = getSupabaseClient();
          const { data, error } = await client.from(table).insert(rows).select('id, data');
          if (error) throw new Error(`[Supabase:${table}] ${error.message}`);
          return (data || []).map((r) => this._wrap({ ...r.data, _id: r.id }));
        }
        const tbl = getLocalTable(table);
        tbl.push(...rows);
        persistLocalStore();
        return rows.map((r) => this._wrap(r.data));
      }
      const saved = await this._upsertRow(input);
      return this._wrap(saved);
    },

    async insertMany(docs) {
      return this.create(docs);
    },

    findByIdAndUpdate(id, update, options = {}) {
      return this.findOneAndUpdate({ _id: String(id) }, update, options);
    },

    findOneAndUpdate(filter, update, options = {}) {
      const qb = {
        _populates: [],
        _select: null,
        select(str) {
          this._select = str;
          return this;
        },
        populate(p, s) {
          if (typeof p === 'string') this._populates.push({ path: p, select: s });
          else if (Array.isArray(p)) this._populates.push(...p);
          else if (p) this._populates.push(p);
          return this;
        },
        async exec() {
          const matches = await model._fetchAllMatching(filter);
          let target = matches[0] || null;
          let resultDoc = null;

          if (!target) {
            if (!options.upsert) return null;
            const seedDoc = {};
            for (const [k, v] of Object.entries(filter || {})) {
              if (!k.startsWith('$') && (typeof v !== 'object' || v === null)) {
                setByPath(seedDoc, k, v);
              }
            }
            const applied = applyUpdate(seedDoc, update, options);
            resultDoc = await model._upsertRow(applied);
          } else {
            const applied = applyUpdate(target, update, options);
            resultDoc = await model._upsertRow(applied);
          }

          let wrapped = model._wrap(
            this._select ? applySelect(resultDoc, this._select) : resultDoc
          );
          if (this._populates.length > 0 && wrapped) {
            await resolvePopulates([wrapped], this._populates, model.refs);
          }
          return wrapped;
        },
        then(res, rej) {
          return this.exec().then(res, rej);
        },
      };
      return qb;
    },

    async updateOne(filter, update, options = {}) {
      const updated = await this.findOneAndUpdate(filter, update, options).exec();
      return { modifiedCount: updated ? 1 : 0, matchedCount: updated ? 1 : 0 };
    },

    async findByIdAndDelete(id) {
      if (!id) return null;
      const existing = await this.findById(id).exec();
      if (!existing) return null;
      await this.deleteMany({ _id: String(id) });
      return existing;
    },

    async deleteMany(filter = {}) {
      const mode = getDbMode();
      const all = await this._fetchAllMatching(filter);
      const ids = all.map((d) => String(d._id));
      if (!ids.length) return { deletedCount: 0 };

      if (mode === 'supabase') {
        const client = getSupabaseClient();
        const { error } = await client.from(table).delete().in('id', ids);
        if (error) throw new Error(`[Supabase:${table}] ${error.message}`);
        return { deletedCount: ids.length };
      }

      const tbl = getLocalTable(table);
      const idSet = new Set(ids);
      const kept = tbl.filter((r) => !idSet.has(r.id));
      tbl.splice(0, tbl.length, ...kept);
      persistLocalStore();
      return { deletedCount: ids.length };
    },
  };

  MODEL_REGISTRY.set(name, model);
  return model;
}
