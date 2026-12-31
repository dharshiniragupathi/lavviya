import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { invalidateCategoriesCache } from '../../hooks/useCategories';
import { invalidateProductsCache } from '../../hooks/useProducts';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';
import {
  Btn,
  ErrorMessage,
  FALLBACK_IMAGE_URL,
  SafeImage,
} from '../../components/ui';
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  updateAdminCategory,
} from '../../services/adminApi';

const toSlug = (value = '') =>
  String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

const toCamelKey = (label = '') => {
  const cleaned = String(label)
    .trim()
    .replace(/[^a-zA-Z0-9\s]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return '';
  return cleaned
    .map((word, index) => {
      const lower = word.toLowerCase();
      if (index === 0) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join('');
};

const COLLECTION_TEMPLATES = [
  {
    name: 'Festive Anarkalis',
    description:
      'Floor-grazing flared silhouettes finished with delicate zari, resham, and hand-worked yokes for intimate celebrations.',
    attributes: [
      {
        key: 'kurtaLength',
        label: 'Garment Length',
        type: 'select',
        options: ['Calf-Length', 'Ankle-Length', 'Floor-Length'],
        required: true,
      },
      {
        key: 'sleeveLength',
        label: 'Sleeve Length',
        type: 'select',
        options: ['Sleeveless', 'Three-Quarter', 'Full'],
        required: true,
      },
      {
        key: 'dupattaIncluded',
        label: 'Dupatta Included',
        type: 'boolean',
        options: [],
        required: false,
      },
      {
        key: 'craftWork',
        label: 'Craft / Work',
        type: 'multiselect',
        options: ['Zari Piping', 'Gota Patti', 'Resham Embroidery', 'Block Print'],
        required: false,
      },
    ],
  },
  {
    name: 'Handloom Sarees',
    description:
      'Airy Chanderi, mulberry silk, and handwoven cotton sarees draped in timeless warm earth palettes.',
    attributes: [
      {
        key: 'sareeLength',
        label: 'Saree Length',
        type: 'select',
        options: ['5.5m', '6.3m (with blouse piece)'],
        required: true,
      },
      {
        key: 'blousePieceIncluded',
        label: 'Blouse Piece Included',
        type: 'boolean',
        options: [],
        required: false,
      },
      {
        key: 'borderStyle',
        label: 'Border Style',
        type: 'text',
        options: [],
        required: false,
      },
      {
        key: 'occasion',
        label: 'Occasion',
        type: 'multiselect',
        options: ['Everyday', 'Workwear', 'Festive', 'Wedding Guest'],
        required: false,
      },
    ],
  },
  {
    name: 'Dupattas & Stoles',
    description:
      'Featherlight organza, mulmul, and hand-embroidered drapes designed to elevate every ensemble.',
    attributes: [
      {
        key: 'dimensions',
        label: 'Length / Dimensions',
        type: 'select',
        options: ['2.25m Stole', '2.5m Dupatta'],
        required: true,
      },
      {
        key: 'edgeFinish',
        label: 'Edge Finish',
        type: 'text',
        options: [],
        required: false,
      },
      {
        key: 'craftWork',
        label: 'Craft / Work',
        type: 'multiselect',
        options: ['Tassels', 'Zari Border', 'Block Print', 'Scalloped'],
        required: false,
      },
    ],
  },
  {
    name: 'Tunics & Kaftans',
    description:
      'Effortless relaxed silhouettes crafted from breathable cottons and linens for warm days and coastal escapes.',
    attributes: [
      {
        key: 'silhouette',
        label: 'Silhouette / Fit',
        type: 'select',
        options: ['Relaxed', 'Boxy', 'Belted', 'A-Line'],
        required: true,
      },
      {
        key: 'sleeveLength',
        label: 'Sleeve Length',
        type: 'select',
        options: ['Short', 'Elbow', 'Three-Quarter', 'Full'],
        required: false,
      },
      {
        key: 'pocketDetail',
        label: 'Pockets Included',
        type: 'boolean',
        options: [],
        required: false,
      },
    ],
  },
  {
    name: 'Festive Sets',
    description:
      'Coordinated kurta, bottom, and dupatta ensembles tailored for weddings, pujas, and evening gatherings.',
    attributes: [
      {
        key: 'pieceCount',
        label: 'Pieces Included',
        type: 'select',
        options: ['2-Piece Set', '3-Piece Set'],
        required: true,
      },
      {
        key: 'bottomStyle',
        label: 'Bottom Style',
        type: 'select',
        options: ['Straight Pants', 'Palazzo', 'Sharara', 'Farshi Salwar', 'Skirt'],
        required: true,
      },
      {
        key: 'dupattaIncluded',
        label: 'Dupatta Included',
        type: 'boolean',
        options: [],
        required: false,
      },
      {
        key: 'occasion',
        label: 'Occasion',
        type: 'multiselect',
        options: ['Festive', 'Puja', 'Sangeet', 'Intimate Gathering'],
        required: false,
      },
    ],
  },
];

const FASHION_ATTRIBUTE_PRESETS = [
  {
    key: 'kurtaLength',
    label: 'Garment Length',
    type: 'select',
    options: ['Short', 'Knee-Length', 'Calf-Length', 'Ankle-Length', 'Floor-Length'],
    required: false,
  },
  {
    key: 'sleeveLength',
    label: 'Sleeve Length',
    type: 'select',
    options: ['Sleeveless', 'Cap Sleeve', 'Short', 'Three-Quarter', 'Full'],
    required: false,
  },
  {
    key: 'neckType',
    label: 'Neckline',
    type: 'text',
    options: [],
    required: false,
  },
  {
    key: 'silhouette',
    label: 'Silhouette / Fit',
    type: 'select',
    options: ['A-Line', 'Straight', 'Anarkali', 'Flared', 'Tiered', 'Wrap', 'Relaxed'],
    required: false,
  },
  {
    key: 'occasion',
    label: 'Occasion',
    type: 'multiselect',
    options: ['Everyday', 'Workwear', 'Festive', 'Resort / Travel', 'Wedding Guest'],
    required: false,
  },
  {
    key: 'craftWork',
    label: 'Work / Craft',
    type: 'multiselect',
    options: ['Plain', 'Block Print', 'Pintuck', 'Zari Piping', 'Chikankari', 'Hand Embroidery'],
    required: false,
  },
  {
    key: 'pieceCount',
    label: 'Pieces Included',
    type: 'select',
    options: ['1-Piece', '2-Piece Set', '3-Piece Set'],
    required: false,
  },
  {
    key: 'bottomStyle',
    label: 'Bottom Style',
    type: 'select',
    options: ['Straight Pants', 'Palazzo', 'Culottes', 'Sharara', 'Skirt'],
    required: false,
  },
  {
    key: 'closureType',
    label: 'Closure Type',
    type: 'text',
    options: [],
    required: false,
  },
  {
    key: 'pocketDetail',
    label: 'Pockets Included',
    type: 'boolean',
    options: [],
    required: false,
  },
  {
    key: 'dupattaIncluded',
    label: 'Dupatta Included',
    type: 'boolean',
    options: [],
    required: false,
  },
  {
    key: 'blousePieceIncluded',
    label: 'Blouse Piece Included',
    type: 'boolean',
    options: [],
    required: false,
  },
];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const ATTRIBUTE_TYPES = [
  { value: 'select', label: 'Dropdown (Single choice)' },
  { value: 'multiselect', label: 'Tags (Multiple choice)' },
  { value: 'text', label: 'Short Text' },
  { value: 'boolean', label: 'Yes / No Checkbox' },
];

const AdminCategoryFormPage = () => {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [loadingPage, setLoadingPage] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [productCount, setProductCount] = useState(0);

  // Form fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [displayOrder, setDisplayOrder] = useState('1');
  const [isActive, setIsActive] = useState(true);

  // Image state
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageRemoved, setImageRemoved] = useState(false);
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef('');

  // Attribute schema builder
  const [attributeSchema, setAttributeSchema] = useState([]);
  const [newAttrLabel, setNewAttrLabel] = useState('');
  const [newAttrKey, setNewAttrKey] = useState('');
  const [newAttrKeyEdited, setNewAttrKeyEdited] = useState(false);
  const [newAttrType, setNewAttrType] = useState('select');
  const [newAttrOptions, setNewAttrOptions] = useState('');
  const [newAttrRequired, setNewAttrRequired] = useState(false);

  // Revoke any local preview blob URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await getAdminCategories();
        const loadedCats = res.data?.categories || [];
        if (!active) return;

        if (isEditing) {
          const found = loadedCats.find((c) => c._id === id);
          if (!found) {
            setError('Category not found.');
            return;
          }
          setName(found.name || '');
          setSlug(found.slug || '');
          setSlugEdited(true);
          setDescription(found.description || '');
          setDisplayOrder(String(found.displayOrder ?? 0));
          setIsActive(found.isActive !== false);
          setProductCount(found.totalProductCount ?? found.productCount ?? 0);
          setImagePreview(found.image?.previewUrl || found.image?.url || '');
          setAttributeSchema(
            Array.isArray(found.attributeSchema)
              ? found.attributeSchema.map((attr) => ({
                  key: attr.key || '',
                  label: attr.label || '',
                  type: attr.type || 'text',
                  options: Array.isArray(attr.options) ? attr.options : [],
                  required: Boolean(attr.required),
                }))
              : []
          );
        } else {
          const maxOrder = loadedCats.reduce(
            (max, c) => Math.max(max, Number(c.displayOrder) || 0),
            0
          );
          setDisplayOrder(String(maxOrder + 1));
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoadingPage(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [id, isEditing]);

  // Auto-generate slug from name when creating
  useEffect(() => {
    if (!slugEdited) {
      setSlug(toSlug(name));
    }
  }, [name, slugEdited]);

  // Auto-generate camelCase key from new attribute label
  useEffect(() => {
    if (!newAttrKeyEdited) {
      setNewAttrKey(toCamelKey(newAttrLabel));
    }
  }, [newAttrLabel, newAttrKeyEdited]);

  const applyTemplate = (template) => {
    setName(template.name);
    setSlugEdited(false);
    setSlug(toSlug(template.name));
    setDescription(template.description);
    setAttributeSchema(
      template.attributes.map((attr) => ({
        ...attr,
        options: [...(attr.options || [])],
      }))
    );
    toast.success(`Applied "${template.name}" template`);
  };

  const showFormError = (message) => {
    const safeMessage = message || 'Could not save category. Please try again.';
    setError(safeMessage);
    toast.error(safeMessage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectImageFile = (file) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error(
        `Unsupported image format (${file.type || 'unknown'}). Use JPG, PNG, WebP, or AVIF.`
      );
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Image must be smaller than 50 MB');
      return;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setImageFile(file);
    setImagePreview(nextUrl);
    setImageRemoved(false);
  };

  const handleRemoveImage = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = '';
    }
    setImageFile(null);
    setImagePreview('');
    setImageRemoved(true);
  };

  const handleTogglePresetAttribute = (preset) => {
    setAttributeSchema((prev) => {
      const exists = prev.some((attr) => attr.key === preset.key);
      if (exists) {
        return prev.filter((attr) => attr.key !== preset.key);
      }
      return [
        ...prev,
        {
          ...preset,
          options: [...(preset.options || [])],
        },
      ];
    });
  };

  const handleAddCustomAttribute = () => {
    const label = newAttrLabel.trim();
    const key = toCamelKey(newAttrKey || label);

    if (!label) {
      toast.error('Enter an attribute label first');
      return;
    }
    if (!key) {
      toast.error('Enter a valid attribute key');
      return;
    }
    if (attributeSchema.some((attr) => attr.key === key)) {
      toast.error(`Attribute key "${key}" already exists`);
      return;
    }

    const parsedOptions =
      newAttrType === 'select' || newAttrType === 'multiselect'
        ? newAttrOptions
            .split(',')
            .map((opt) => opt.trim())
            .filter(Boolean)
        : [];

    if (
      (newAttrType === 'select' || newAttrType === 'multiselect') &&
      parsedOptions.length === 0
    ) {
      toast.error('Add at least one comma-separated option for choice fields');
      return;
    }

    setAttributeSchema((prev) => [
      ...prev,
      {
        key,
        label,
        type: newAttrType,
        options: parsedOptions,
        required: newAttrRequired,
      },
    ]);

    setNewAttrLabel('');
    setNewAttrKey('');
    setNewAttrKeyEdited(false);
    setNewAttrType('select');
    setNewAttrOptions('');
    setNewAttrRequired(false);
  };

  const updateAttributeField = (index, field, value) => {
    setAttributeSchema((prev) =>
      prev.map((attr, idx) =>
        idx === index ? { ...attr, [field]: value } : attr
      )
    );
  };

  const moveAttribute = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= attributeSchema.length) return;
    setAttributeSchema((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeAttribute = (index) => {
    setAttributeSchema((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    if (trimmedName.length < 2) {
      showFormError('Category name must be at least 2 characters.');
      return;
    }

    for (const attr of attributeSchema) {
      if (!attr.label.trim() || !attr.key.trim()) {
        showFormError('Every garment attribute must have a label and key.');
        return;
      }
      if (
        (attr.type === 'select' || attr.type === 'multiselect') &&
        (!Array.isArray(attr.options) || attr.options.length === 0)
      ) {
        showFormError(`Add at least one option for "${attr.label}".`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', trimmedName);
      const finalSlug = toSlug(slug || trimmedName);
      if (finalSlug) {
        formData.append('slug', finalSlug);
      }
      formData.append('description', description.trim());
      formData.append('displayOrder', String(Number(displayOrder) || 0));
      formData.append('isActive', String(isActive));
      formData.append(
        'attributeSchema',
        JSON.stringify(
          attributeSchema.map((attr) => ({
            key: attr.key.trim(),
            label: attr.label.trim(),
            type: attr.type,
            options:
              attr.type === 'select' || attr.type === 'multiselect'
                ? attr.options
                : [],
            required: Boolean(attr.required),
          }))
        )
      );

      if (imageFile) {
        formData.append('image', imageFile);
      } else if (isEditing && imageRemoved) {
        formData.append('image', JSON.stringify({ url: '', publicId: '' }));
      }

      if (isEditing) {
        await updateAdminCategory(id, formData);
        invalidateCategoriesCache();
        invalidateProductsCache();
        toast.success(`Updated category "${trimmedName}"`);
      } else {
        await createAdminCategory(formData);
        invalidateCategoriesCache();
        invalidateProductsCache();
        toast.success(`Created category "${trimmedName}"`);
      }

      navigate('/admin/categories');
    } catch (err) {
      showFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivateCategory = async () => {
    setDeleting(true);
    try {
      await deleteAdminCategory(id, { permanent: false });
      invalidateCategoriesCache();
      invalidateProductsCache();
      toast.success(`"${name.trim() || 'Category'}" deactivated`);
      setDeleteDialogOpen(false);
      navigate('/admin/categories');
    } catch (err) {
      showFormError(err.message);
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const handlePermanentDeleteCategory = async () => {
    setDeleting(true);
    try {
      await deleteAdminCategory(id, { permanent: true });
      invalidateCategoriesCache();
      invalidateProductsCache();
      toast.success(`"${name.trim() || 'Category'}" permanently deleted`);
      setDeleteDialogOpen(false);
      navigate('/admin/categories');
    } catch (err) {
      showFormError(err.message);
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loadingPage) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 rounded-xl shimmer" />
        <div className="h-96 rounded-2xl shimmer" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/categories"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-muted-mocha hover:text-deep-chocolate"
          >
            <ArrowLeft size={13} /> Back to Categories
          </Link>
          <h1 className="font-display text-3xl text-deep-chocolate mt-2">
            {isEditing ? 'Edit Category' : 'Add New Category'}
          </h1>
          <p className="text-xs text-muted-mocha mt-1">
            Organize LAAVIYA collections and define the garment details asked when adding products.
          </p>
        </div>

        <div className="flex gap-3">
          {isEditing && (
            <Link to={`/admin/products/new?category=${id}`}>
              <Btn type="button" variant="champagne">
                <Plus size={14} /> Add Product
              </Btn>
            </Link>
          )}
          <Link to="/admin/categories">
            <Btn type="button" variant="secondary">
              Cancel
            </Btn>
          </Link>
          <Btn type="submit" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : isEditing
                ? 'Save Changes'
                : 'Publish Category'}
          </Btn>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* Quick-start Templates (Create mode only) */}
      {!isEditing && (
        <section className="rounded-2xl border border-champagne-beige/60 bg-soft-sand/30 p-5">
          <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-mocha mb-3">
            <Sparkles size={14} className="text-deep-chocolate" />
            <span>Quick-Start Collection Templates</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {COLLECTION_TEMPLATES.map((template) => (
              <button
                key={template.name}
                type="button"
                onClick={() => applyTemplate(template)}
                className="rounded-full border border-champagne-beige bg-white px-4 py-1.5 text-xs font-medium text-deep-chocolate hover:bg-deep-chocolate hover:text-warm-ivory hover:border-deep-chocolate transition-colors"
              >
                + {template.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 1. Collection Details */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-5">
        <h2 className="font-display text-xl text-deep-chocolate">
          Collection Details
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Category Name *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Festive Anarkalis"
              className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              URL Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(toSlug(e.target.value));
              }}
              placeholder="festive-anarkalis"
              className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
            <p className="mt-1.5 text-[11px] text-muted-mocha">
              Storefront link: <span className="font-mono">/shop?category={slug || 'your-slug'}</span>
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs uppercase tracking-widest text-muted-mocha">
              Editorial Description
            </label>
            <span className="text-[11px] text-muted-mocha">
              {description.length}/600
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={600}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share a short poetic note about the silhouettes, fabrics, and mood of this collection…"
            className="w-full rounded-xl border border-soft-sand px-4 py-3 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4 items-center pt-1">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Display Order
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(e.target.value)}
              className="w-full sm:w-40 rounded-xl border border-soft-sand px-4 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
            <p className="mt-1.5 text-[11px] text-muted-mocha">
              Lower numbers appear first in the navbar and homepage collections.
            </p>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-deep-chocolate pt-2">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-deep-chocolate"
            />
            Active on storefront (visible in navigation &amp; shop filters)
          </label>
        </div>
      </section>

      {/* 2. Collection Cover Image & Live Storefront Card Preview */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-deep-chocolate">
              Collection Cover Image
            </h2>
            <p className="text-xs text-muted-mocha mt-0.5">
              Displayed on the homepage “Shop by Category” editorial tile (3:4 portrait recommended).
            </p>
          </div>

          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={(e) => {
                handleSelectImageFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <Btn
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={14} /> {imagePreview ? 'Change Image' : 'Select Image'}
            </Btn>
            {imagePreview && (
              <button
                type="button"
                onClick={handleRemoveImage}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 px-4 py-2 text-xs uppercase tracking-[0.16em] text-red-700 hover:bg-red-50 transition-colors"
              >
                <Trash2 size={13} /> Remove
              </button>
            )}
          </div>
        </div>

        <div className="grid md:grid-cols-5 gap-6 items-start">
          {/* Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleSelectImageFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="md:col-span-3 cursor-pointer rounded-2xl border-2 border-dashed border-champagne-beige/70 bg-warm-ivory/60 px-6 py-12 text-center hover:bg-soft-sand/30 transition-colors"
          >
            <UploadCloud size={28} className="mx-auto text-muted-mocha mb-2" />
            <p className="text-sm font-medium text-deep-chocolate">
              Drag &amp; drop a cover photograph here, or click to browse
            </p>
            <p className="text-xs text-muted-mocha mt-1">
              Supports JPG, PNG, WebP, AVIF (up to 50 MB). Saved automatically on publish.
            </p>
            {imageFile && (
              <p className="mt-3 inline-block rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-medium text-emerald-800">
                Selected: {imageFile.name}
              </p>
            )}
          </div>

          {/* Live Storefront Card Preview */}
          <div className="md:col-span-2">
            <p className="text-[10px] uppercase tracking-[0.22em] text-muted-mocha mb-2">
              Storefront Card Preview
            </p>
            <div className="relative overflow-hidden rounded-2xl aspect-[3/4] max-w-[260px] bg-soft-sand/50 border border-soft-sand">
              <SafeImage
                src={imagePreview || FALLBACK_IMAGE_URL}
                alt={name || 'Category preview'}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-deep-chocolate/85 via-deep-chocolate/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-5">
                <p className="text-[9px] uppercase tracking-[0.26em] text-champagne-beige mb-1">
                  Curated Collection
                </p>
                <h3 className="font-display text-xl text-warm-ivory">
                  {name.trim() || 'Category Name'}
                </h3>
                <p className="mt-1.5 text-[11px] text-warm-ivory/75 leading-relaxed line-clamp-2">
                  {description.trim() ||
                    `Explore our ${name.trim() || 'new'} collection crafted in natural fabrics.`}
                </p>
                <span className="inline-block mt-3 text-[9px] uppercase tracking-[0.22em] text-champagne-beige border-b border-champagne-beige/50 pb-0.5">
                  Shop {name.trim() || 'Collection'} →
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Garment Attributes Schema */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-6">
        <div>
          <h2 className="font-display text-xl text-deep-chocolate">
            Garment Attributes Schema
          </h2>
          <p className="text-xs text-muted-mocha mt-0.5">
            Define category-specific details (like length, sleeves, craft, or dupatta) that appear automatically on the Add Product form for this collection.
          </p>
        </div>

        {/* Fashion Presets */}
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-mocha mb-2.5">
            Fashion Attribute Presets
          </p>
          <div className="flex flex-wrap gap-2">
            {FASHION_ATTRIBUTE_PRESETS.map((preset) => {
              const active = attributeSchema.some(
                (attr) => attr.key === preset.key
              );
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() => handleTogglePresetAttribute(preset)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-deep-chocolate bg-deep-chocolate text-warm-ivory font-medium'
                      : 'border-soft-sand text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Configured Attributes List */}
        {attributeSchema.length > 0 && (
          <div className="space-y-3 border-t border-soft-sand pt-5">
            <p className="text-xs uppercase tracking-widest text-muted-mocha">
              Configured Attributes ({attributeSchema.length})
            </p>
            {attributeSchema.map((attr, idx) => (
              <div
                key={`${attr.key}-${idx}`}
                className="rounded-xl border border-soft-sand bg-warm-ivory/40 p-4 space-y-3"
              >
                <div className="grid sm:grid-cols-12 gap-3 items-center">
                  <div className="sm:col-span-4">
                    <label className="block text-[10px] uppercase tracking-wider text-muted-mocha mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={attr.label}
                      onChange={(e) =>
                        updateAttributeField(idx, 'label', e.target.value)
                      }
                      className="w-full rounded-lg border border-soft-sand bg-white px-3 py-1.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] uppercase tracking-wider text-muted-mocha mb-1">
                      Key
                    </label>
                    <input
                      type="text"
                      value={attr.key}
                      onChange={(e) =>
                        updateAttributeField(
                          idx,
                          'key',
                          toCamelKey(e.target.value)
                        )
                      }
                      className="w-full rounded-lg border border-soft-sand bg-white px-3 py-1.5 text-xs font-mono text-deep-chocolate outline-none focus:border-champagne-beige"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] uppercase tracking-wider text-muted-mocha mb-1">
                      Input Type
                    </label>
                    <select
                      value={attr.type}
                      onChange={(e) =>
                        updateAttributeField(idx, 'type', e.target.value)
                      }
                      className="w-full rounded-lg border border-soft-sand bg-white px-3 py-1.5 text-xs text-deep-chocolate outline-none focus:border-champagne-beige"
                    >
                      {ATTRIBUTE_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2 flex items-center justify-end gap-1 pt-4">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveAttribute(idx, -1)}
                      className="rounded-md border border-soft-sand bg-white p-1.5 text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === attributeSchema.length - 1}
                      onClick={() => moveAttribute(idx, 1)}
                      className="rounded-md border border-soft-sand bg-white p-1.5 text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAttribute(idx)}
                      className="rounded-md border border-soft-sand bg-white p-1.5 text-red-600 hover:bg-red-50"
                      title="Remove attribute"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  {(attr.type === 'select' || attr.type === 'multiselect') ? (
                    <div className="flex-1 min-w-[220px]">
                      <label className="block text-[10px] uppercase tracking-wider text-muted-mocha mb-1">
                        Options (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={(attr.options || []).join(', ')}
                        onChange={(e) =>
                          updateAttributeField(
                            idx,
                            'options',
                            e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean)
                          )
                        }
                        placeholder="e.g., Short, Knee-Length, Calf-Length"
                        className="w-full rounded-lg border border-soft-sand bg-white px-3 py-1.5 text-xs text-deep-chocolate outline-none focus:border-champagne-beige"
                      />
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted-mocha italic">
                      {attr.type === 'boolean'
                        ? 'Shown as a Yes / No checkbox on the product form.'
                        : 'Shown as a free-text input on the product form.'}
                    </span>
                  )}

                  <label className="inline-flex items-center gap-2 text-xs text-deep-chocolate cursor-pointer pt-3">
                    <input
                      type="checkbox"
                      checked={Boolean(attr.required)}
                      onChange={(e) =>
                        updateAttributeField(idx, 'required', e.target.checked)
                      }
                      className="h-3.5 w-3.5 accent-deep-chocolate"
                    />
                    Required
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add Custom Attribute */}
        <div className="border-t border-soft-sand pt-5 space-y-3">
          <p className="text-xs uppercase tracking-widest text-muted-mocha">
            Add Custom Attribute
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={newAttrLabel}
              onChange={(e) => setNewAttrLabel(e.target.value)}
              placeholder="Label (e.g., Dupatta Fabric)"
              className="rounded-xl border border-soft-sand px-3.5 py-2 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
            <input
              type="text"
              value={newAttrKey}
              onChange={(e) => {
                setNewAttrKeyEdited(true);
                setNewAttrKey(e.target.value);
              }}
              placeholder="Key (e.g., dupattaFabric)"
              className="rounded-xl border border-soft-sand px-3.5 py-2 text-xs font-mono text-deep-chocolate outline-none focus:border-champagne-beige"
            />
            <select
              value={newAttrType}
              onChange={(e) => setNewAttrType(e.target.value)}
              className="rounded-xl border border-soft-sand px-3 py-2 text-sm bg-white text-deep-chocolate outline-none focus:border-champagne-beige"
            >
              {ATTRIBUTE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-deep-chocolate px-2 cursor-pointer">
              <input
                type="checkbox"
                checked={newAttrRequired}
                onChange={(e) => setNewAttrRequired(e.target.checked)}
                className="h-4 w-4 accent-deep-chocolate"
              />
              Required field
            </label>
          </div>

          <div className="flex flex-wrap gap-3 items-center">
            {(newAttrType === 'select' || newAttrType === 'multiselect') && (
              <input
                type="text"
                value={newAttrOptions}
                onChange={(e) => setNewAttrOptions(e.target.value)}
                placeholder="Options separated by commas (e.g., Organza, Mulmul, Chanderi)"
                className="flex-1 min-w-[260px] rounded-xl border border-soft-sand px-3.5 py-2 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
              />
            )}
            <Btn
              type="button"
              variant="secondary"
              onClick={handleAddCustomAttribute}
            >
              <Plus size={14} /> Add Attribute
            </Btn>
          </div>
        </div>
      </section>

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {isEditing && (
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              disabled={submitting || deleting}
              className="inline-flex items-center gap-2 rounded-full border border-red-200 px-5 py-3 text-xs font-medium uppercase tracking-[0.18em] text-red-700 hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              <Trash2 size={14} /> Delete Category
            </button>
          )}
        </div>
        <div className="flex gap-3">
          {isEditing && (
            <Link to={`/admin/products/new?category=${id}`}>
              <Btn type="button" variant="champagne">
                <Plus size={14} /> Add Product
              </Btn>
            </Link>
          )}
          <Link to="/admin/categories">
            <Btn type="button" variant="secondary">
              Cancel
            </Btn>
          </Link>
          <Btn type="submit" disabled={submitting}>
            {submitting
              ? 'Saving…'
              : isEditing
                ? 'Save Changes'
                : 'Publish Category'}
          </Btn>
        </div>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        title={`Remove "${name.trim() || 'this category'}"?`}
        description={
          productCount > 0
            ? `This category currently has ${productCount} product(s). You can deactivate it to hide it from the storefront, or move/delete those products before permanently deleting it.`
            : 'You can safely deactivate this category to hide it from the storefront, or permanently delete it and remove its cover image.'
        }
        confirmLabel="Delete Permanently"
        secondaryAction={
          isActive
            ? {
                label: 'Deactivate (Hide)',
                onClick: handleDeactivateCategory,
              }
            : null
        }
        loading={deleting}
        onConfirm={handlePermanentDeleteCategory}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </form>
  );
};

export default AdminCategoryFormPage;
