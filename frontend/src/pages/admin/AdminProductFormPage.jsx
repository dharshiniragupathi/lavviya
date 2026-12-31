import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { invalidateCategoriesCache } from '../../hooks/useCategories';
import { invalidateProductsCache } from '../../hooks/useProducts';
import { Btn, ErrorMessage, SafeImage } from '../../components/ui';
import {
  createAdminProduct,
  deleteAdminMedia,
  getAdminCategories,
  getAdminProductById,
  replaceAdminMedia,
  updateAdminProduct,
  uploadAdminMedia,
} from '../../services/adminApi';
import { BRAND_PALETTE, SIZES_ORDER } from '../../utils/constants';

const CARE_PRESETS = [
  'Dry clean recommended',
  'Gentle cold hand wash',
  'Dry in shade',
  'Steam iron on reverse',
];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const PALETTE_SKU_CODES = {
  'deep chocolate brown': 'CHOC',
  'champagne beige': 'CHMP',
  'warm ivory': 'IVRY',
  'soft sand': 'SAND',
  'muted mocha': 'MOCH',
  'warm charcoal': 'CHAR',
};

const UPLOAD_BATCH_SIZE = 2;

const slugCode = (value = '') =>
  String(value)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 4) || 'VAR';

const buildColourCodeMap = (colours = []) => {
  const used = new Set();
  const codeMap = new Map();

  colours.forEach((colour) => {
    const rawName = String(colour?.name || '').trim();
    const key = rawName.toLowerCase();
    const base = PALETTE_SKU_CODES[key] || slugCode(rawName);
    let candidate = base;
    let counter = 2;
    while (used.has(candidate)) {
      candidate = `${base.slice(0, 3)}${counter}`;
      counter += 1;
    }
    used.add(candidate);
    codeMap.set(key, candidate);
  });

  return codeMap;
};

const buildSkuSuffix = () =>
  Math.random().toString(36).slice(2, 5).toUpperCase();

const buildVariantKey = (size, colourName) =>
  `${String(size).trim()}::${String(colourName).trim().toLowerCase()}`;

const AdminProductFormPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedCategory = searchParams.get('category') || '';
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loadingPage, setLoadingPage] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [skuEdited, setSkuEdited] = useState(isEditing);
  const [skuSuffix] = useState(buildSkuSuffix);
  const [categoryId, setCategoryId] = useState('');
  const [description, setDescription] = useState('');
  const [sellingPrice, setSellingPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [isActive, setIsActive] = useState(true);

  const [fabricDetails, setFabricDetails] = useState({
    fabric: '',
    weave: '',
    lining: '',
    transparency: '',
    stretch: '',
  });

  const [careInstructions, setCareInstructions] = useState([
    'Gentle cold hand wash',
    'Dry in shade',
  ]);
  const [newCareLine, setNewCareLine] = useState('');
  const [attributes, setAttributes] = useState({});

  // Sizes & Colours -> Variant Stock Matrix
  const [selectedSizes, setSelectedSizes] = useState(['S', 'M', 'L']);
  const [customSize, setCustomSize] = useState('');
  const [selectedColours, setSelectedColours] = useState([
    { name: 'Warm Ivory', hex: '#F7F1E8' },
  ]);
  const [newColourName, setNewColourName] = useState('');
  const [newColourHex, setNewColourHex] = useState('#CDB295');
  const [variantMap, setVariantMap] = useState({});
  const [bulkStock, setBulkStock] = useState('10');

  // Images state: pending local files + uploaded/saved Cloudinary items
  const [images, setImages] = useState([]);
  const fileInputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const colourNameInputRef = useRef(null);
  const [replaceIndex, setReplaceIndex] = useState(null);

  // Track newly uploaded publicIds during this session so abandoned uploads get cleaned up
  const sessionUploadedIdsRef = useRef(new Set());
  const savedSuccessfullyRef = useRef(false);

  const cleanupAbandonedUploads = useCallback(async () => {
    if (savedSuccessfullyRef.current) return;
    const ids = Array.from(sessionUploadedIdsRef.current);
    if (ids.length === 0) return;
    sessionUploadedIdsRef.current.clear();
    await Promise.all(ids.map((pubId) => deleteAdminMedia(pubId).catch(() => null)));
  }, []);

  useEffect(() => {
    return () => {
      cleanupAbandonedUploads();
    };
  }, [cleanupAbandonedUploads]);

  // Load categories and existing product (when editing)
  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const catRes = await getAdminCategories();
        const loadedCats = catRes.data?.categories || [];
        if (!active) return;
        setCategories(loadedCats);

        if (isEditing) {
          const prodRes = await getAdminProductById(id);
          const p = prodRes.data?.product;
          if (!active || !p) return;

          setName(p.name || '');
          setSku(p.sku || '');
          setSkuEdited(true);
          setCategoryId(p.category?._id || p.category || '');
          setDescription(p.description || '');
          setSellingPrice(String(p.sellingPrice ?? ''));
          setOriginalPrice(String(p.originalPrice ?? ''));
          setIsFeatured(Boolean(p.isFeatured));
          setIsNewArrival(Boolean(p.isNewArrival));
          setIsActive(p.isActive !== false);

          setFabricDetails({
            fabric: p.fabricDetails?.fabric || '',
            weave: p.fabricDetails?.weave || '',
            lining: p.fabricDetails?.lining || '',
            transparency: p.fabricDetails?.transparency || '',
            stretch: p.fabricDetails?.stretch || '',
          });

          setCareInstructions(
            Array.isArray(p.careInstructions) ? p.careInstructions : []
          );
          setAttributes(p.attributes || {});

          const existingVariants = Array.isArray(p.variants) ? p.variants : [];
          const sizeSet = new Set(p.sizes || []);
          const colourMap = new Map();
          (p.colours || []).forEach((c) => {
            if (c?.name) colourMap.set(c.name.toLowerCase(), c);
          });

          const vMap = {};
          existingVariants.forEach((v) => {
            if (v.size) sizeSet.add(v.size);
            if (v.colour?.name) {
              colourMap.set(v.colour.name.toLowerCase(), {
                name: v.colour.name,
                hex: v.colour.hex || '#301A0D',
              });
            }
            const k = buildVariantKey(v.size, v.colour?.name || '');
            vMap[k] = {
              _id: v._id,
              sku: v.sku,
              stockQuantity: Number(v.stockQuantity ?? 0),
              priceOverride: v.priceOverride ?? '',
              isActive: v.isActive !== false,
            };
          });

          setSelectedSizes(Array.from(sizeSet));
          setSelectedColours(Array.from(colourMap.values()));
          setVariantMap(vMap);

          setImages(
            (p.images || []).map((img) => ({
              kind: 'saved',
              url: img.url,
              publicId: img.publicId,
              alt: img.alt || p.name || '',
              isPrimary: Boolean(img.isPrimary),
              thumbnailUrl: img.thumbnailUrl || img.url,
              previewUrl: img.previewUrl || img.url,
            }))
          );
        } else if (loadedCats.length > 0) {
          const matchedCat = preselectedCategory
            ? loadedCats.find(
                (c) =>
                  c._id === preselectedCategory || c.slug === preselectedCategory
              )
            : null;
          setCategoryId(matchedCat?._id || loadedCats[0]._id);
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
  }, [id, isEditing, preselectedCategory]);

  // Auto-generate a unique readable base SKU when creating a new product
  useEffect(() => {
    if (!isEditing && !skuEdited && name.trim().length >= 2) {
      const code = name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 10)
        .replace(/-$/g, '');
      if (code) {
        setSku(`LAA-${code}-${skuSuffix}`);
      }
    }
  }, [name, skuEdited, skuSuffix, isEditing]);

  const selectedCategory = useMemo(
    () => categories.find((c) => c._id === categoryId) || null,
    [categories, categoryId]
  );

  // Build Size x Colour combinations cleanly with guaranteed unique variant SKUs
  const variantRows = useMemo(() => {
    const rows = [];
    const baseSku = (sku || `LAA-PROD-${skuSuffix}`).trim().toUpperCase();
    const colourCodes = buildColourCodeMap(selectedColours);
    const seenVariantSkus = new Set();

    // Reserve existing variant SKUs first so newly added colours never collide with them
    selectedColours.forEach((colour) => {
      selectedSizes.forEach((size) => {
        const key = buildVariantKey(size, colour.name);
        const existingSku = variantMap[key]?.sku;
        if (existingSku) {
          seenVariantSkus.add(String(existingSku).trim().toUpperCase());
        }
      });
    });

    const assignedSkus = new Set();
    selectedColours.forEach((colour) => {
      const colourCode =
        colourCodes.get(String(colour.name || '').trim().toLowerCase()) ||
        slugCode(colour.name);

      selectedSizes.forEach((size) => {
        const key = buildVariantKey(size, colour.name);
        const existing = variantMap[key];
        let candidateSku = existing?.sku
          ? String(existing.sku).trim().toUpperCase()
          : `${baseSku}-${slugCode(size)}-${colourCode}`;
        let counter = 2;
        while (
          assignedSkus.has(candidateSku) ||
          (!existing?.sku && seenVariantSkus.has(candidateSku))
        ) {
          candidateSku = `${baseSku}-${slugCode(size)}-${colourCode}${counter}`;
          counter += 1;
        }
        assignedSkus.add(candidateSku);
        seenVariantSkus.add(candidateSku);

        rows.push({
          key,
          size,
          colour,
          sku: candidateSku,
          stockQuantity:
            existing?.stockQuantity !== undefined ? existing.stockQuantity : 10,
          priceOverride: existing?.priceOverride ?? '',
          isActive: existing?.isActive !== false,
        });
      });
    });
    return rows;
  }, [selectedSizes, selectedColours, variantMap, sku, skuSuffix]);

  const updateVariantField = (key, field, value) => {
    setVariantMap((prev) => {
      const current = prev[key] || {};
      return {
        ...prev,
        [key]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const applyBulkStock = () => {
    const parsed = Number(bulkStock);
    if (!Number.isInteger(parsed) || parsed < 0) {
      toast.error('Bulk stock must be a whole non-negative number');
      return;
    }
    setVariantMap((prev) => {
      const next = { ...prev };
      variantRows.forEach((row) => {
        next[row.key] = {
          ...(next[row.key] || {}),
          sku: row.sku,
          stockQuantity: parsed,
          isActive: row.isActive,
        };
      });
      return next;
    });
    toast.success(`Set stock to ${parsed} for all ${variantRows.length} variants`);
  };

  const toggleSize = (size) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  };

  const handleAddCustomSize = () => {
    const trimmed = customSize.trim().toUpperCase();
    if (!trimmed) return;
    if (!selectedSizes.includes(trimmed)) {
      setSelectedSizes((prev) => [...prev, trimmed]);
    }
    setCustomSize('');
  };

  const togglePaletteColour = (swatch) => {
    setSelectedColours((prev) => {
      const exists = prev.some(
        (c) => c.name.toLowerCase() === swatch.name.toLowerCase()
      );
      if (exists) {
        return prev.filter(
          (c) => c.name.toLowerCase() !== swatch.name.toLowerCase()
        );
      }
      return [...prev, swatch];
    });
  };

  const handleAddCustomColour = () => {
    const trimmed = newColourName.trim();
    const hex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(newColourHex)
      ? newColourHex
      : '#301A0D';

    if (!trimmed) {
      toast.error('Enter a colour name (e.g., Sage Olive) before adding');
      colourNameInputRef.current?.focus();
      return;
    }

    const existingIndex = selectedColours.findIndex(
      (c) => c.name.toLowerCase() === trimmed.toLowerCase()
    );

    if (existingIndex !== -1) {
      setSelectedColours((prev) =>
        prev.map((c, idx) => (idx === existingIndex ? { ...c, hex } : c))
      );
      toast.success(`Updated swatch for "${selectedColours[existingIndex].name}"`);
    } else {
      setSelectedColours((prev) => [...prev, { name: trimmed, hex }]);
      toast.success(`Added colour "${trimmed}"`);
    }
    setNewColourName('');
  };

  const handleUpdateColourHex = (colourName, hex) => {
    setSelectedColours((prev) =>
      prev.map((c) =>
        c.name.toLowerCase() === colourName.toLowerCase() ? { ...c, hex } : c
      )
    );
  };

  const showFormError = (message) => {
    const safeMessage = message || 'Could not save product. Please try again.';
    setError(safeMessage);
    toast.error(safeMessage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Image management handlers
  const handleSelectFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    const selected = [];
    for (const file of incoming) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        toast.error(
          `Skipped "${file.name}" (${file.type || 'unknown'}). Use JPG, PNG, WebP, or AVIF.`
        );
        continue;
      }
      if (file.size > 50 * 1024 * 1024) {
        toast.error(`Skipped "${file.name}" — image must be smaller than 50 MB.`);
        continue;
      }
      selected.push(file);
    }
    if (selected.length === 0) return;

    setImages((prev) => {
      const hasPrimary = prev.some((img) => img.isPrimary);
      const added = selected.map((file, index) => ({
        kind: 'pending',
        tempId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        alt: name || file.name,
        isPrimary: !hasPrimary && prev.length === 0 && index === 0,
      }));
      return [...prev, ...added];
    });
  };

  const handleUploadPendingImages = async () => {
    const pendingEntries = images
      .map((img, idx) => ({ img, idx }))
      .filter(({ img }) => img.kind === 'pending');

    if (pendingEntries.length === 0) {
      toast('All selected images are already uploaded');
      return images;
    }

    setUploadingImages(true);
    try {
      const nextImages = [...images];
      let uploadedTotal = 0;

      // Upload in small batches so multiple large (20–50 MB) images never hit body/count/timeout limits
      for (let start = 0; start < pendingEntries.length; start += UPLOAD_BATCH_SIZE) {
        const batch = pendingEntries.slice(start, start + UPLOAD_BATCH_SIZE);
        const res = await uploadAdminMedia(
          batch.map((entry) => entry.img.file),
          'products'
        );
        const uploaded = res.data?.images || [];

        batch.forEach(({ img, idx }, i) => {
          const up = uploaded[i];
          if (!up) return;
          URL.revokeObjectURL(img.previewUrl);
          sessionUploadedIdsRef.current.add(up.publicId);
          nextImages[idx] = {
            kind: 'saved',
            url: up.url,
            publicId: up.publicId,
            alt: img.alt || name || '',
            isPrimary: img.isPrimary,
            thumbnailUrl: up.thumbnailUrl || up.url,
            previewUrl: up.previewUrl || up.url,
          };
          uploadedTotal += 1;
        });

        setImages([...nextImages]);
      }

      toast.success(`Uploaded ${uploadedTotal} image(s)`);
      return nextImages;
    } catch (err) {
      showFormError(`Image upload failed: ${err.message}`);
      return null;
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemoveImage = async (index) => {
    const target = images[index];
    if (!target) return;

    if (target.kind === 'pending') {
      URL.revokeObjectURL(target.previewUrl);
    } else if (
      target.publicId &&
      sessionUploadedIdsRef.current.has(target.publicId)
    ) {
      sessionUploadedIdsRef.current.delete(target.publicId);
      await deleteAdminMedia(target.publicId).catch(() => null);
    }

    setImages((prev) => {
      const filtered = prev.filter((_, i) => i !== index);
      if (filtered.length > 0 && !filtered.some((img) => img.isPrimary)) {
        filtered[0] = { ...filtered[0], isPrimary: true };
      }
      return filtered;
    });
  };

  const handleReplaceImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || replaceIndex === null) return;

    const target = images[replaceIndex];
    if (!target) return;

    if (target.kind === 'pending') {
      URL.revokeObjectURL(target.previewUrl);
      const nextUrl = URL.createObjectURL(file);
      setImages((prev) =>
        prev.map((img, i) =>
          i === replaceIndex ? { ...img, file, previewUrl: nextUrl } : img
        )
      );
      setReplaceIndex(null);
      return;
    }

    setUploadingImages(true);
    try {
      const res = await replaceAdminMedia(target.publicId, file, 'products');
      const uploaded = res.data?.image;
      if (uploaded) {
        sessionUploadedIdsRef.current.delete(target.publicId);
        sessionUploadedIdsRef.current.add(uploaded.publicId);
        setImages((prev) =>
          prev.map((img, i) =>
            i === replaceIndex
              ? {
                  ...img,
                  url: uploaded.url,
                  publicId: uploaded.publicId,
                  thumbnailUrl: uploaded.thumbnailUrl || uploaded.url,
                  previewUrl: uploaded.previewUrl || uploaded.url,
                }
              : img
          )
        );
        toast.success('Image replaced');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingImages(false);
      setReplaceIndex(null);
    }
  };

  const moveImage = (index, direction) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= images.length) return;
    setImages((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  };

  const setPrimaryImage = (index) => {
    setImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }))
    );
  };

  const handleAddCareLine = () => {
    const trimmed = newCareLine.trim();
    if (!trimmed) return;
    if (!careInstructions.includes(trimmed)) {
      setCareInstructions((prev) => [...prev, trimmed]);
    }
    setNewCareLine('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (description.trim().length < 5) {
      showFormError('Product description must be at least 5 characters.');
      return;
    }
    if (!categoryId) {
      showFormError('Please select a category');
      return;
    }
    // Auto-include any custom colour typed in the input even if user forgot to click "+ Add Colour"
    const pendingColourName = newColourName.trim();
    const pendingColourHex = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(newColourHex)
      ? newColourHex
      : '#301A0D';
    let effectiveColours = selectedColours;
    let effectiveVariantRows = variantRows;

    if (
      pendingColourName &&
      !selectedColours.some(
        (c) => c.name.toLowerCase() === pendingColourName.toLowerCase()
      )
    ) {
      const pendingColour = { name: pendingColourName, hex: pendingColourHex };
      effectiveColours = [...selectedColours, pendingColour];
      const baseSku = (sku || `LAA-PROD-${skuSuffix}`).trim().toUpperCase();
      const colourCodes = buildColourCodeMap(effectiveColours);
      const colourCode =
        colourCodes.get(pendingColourName.toLowerCase()) ||
        slugCode(pendingColourName);
      const usedSkus = new Set(
        variantRows.map((row) => row.sku.trim().toUpperCase())
      );
      const extraRows = selectedSizes.map((size) => {
        let candidateSku = `${baseSku}-${slugCode(size)}-${colourCode}`;
        let counter = 2;
        while (usedSkus.has(candidateSku)) {
          candidateSku = `${baseSku}-${slugCode(size)}-${colourCode}${counter}`;
          counter += 1;
        }
        usedSkus.add(candidateSku);
        return {
          key: buildVariantKey(size, pendingColourName),
          size,
          colour: pendingColour,
          sku: candidateSku,
          stockQuantity: Number(bulkStock) >= 0 ? Math.floor(Number(bulkStock) || 0) : 10,
          priceOverride: '',
          isActive: true,
        };
      });
      effectiveVariantRows = [...variantRows, ...extraRows];
    }

    if (effectiveVariantRows.length === 0) {
      showFormError('Select at least one size and one colour to generate variants');
      return;
    }
    const sellingNum = Number(sellingPrice);
    const originalNum = Number(originalPrice);
    if (!Number.isFinite(sellingNum) || sellingNum < 0) {
      showFormError('Please enter a valid non-negative selling price');
      return;
    }
    if (!Number.isFinite(originalNum) || originalNum < sellingNum) {
      showFormError('Original price must be greater than or equal to selling price');
      return;
    }

    for (const row of effectiveVariantRows) {
      const qty = Number(row.stockQuantity);
      if (!Number.isInteger(qty) || qty < 0) {
        showFormError(`Stock quantity for ${row.sku} must be a whole number >= 0`);
        return;
      }
    }

    setSubmitting(true);
    try {
      let finalImages = images;
      if (images.some((img) => img.kind === 'pending')) {
        const uploadedList = await handleUploadPendingImages();
        if (!uploadedList) {
          setSubmitting(false);
          return;
        }
        finalImages = uploadedList;
      }

      const normalizedImages = finalImages.map((img, index) => ({
        url: img.url,
        publicId: img.publicId,
        alt: img.alt || name.trim(),
        isPrimary:
          finalImages.some((i) => i.isPrimary)
            ? Boolean(img.isPrimary)
            : index === 0,
        sortOrder: index,
      }));

      const payload = {
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        category: categoryId,
        description: description.trim(),
        sellingPrice: sellingNum,
        originalPrice: originalNum,
        sizes: selectedSizes,
        colours: effectiveColours,
        variants: effectiveVariantRows.map((row) => ({
          sku: row.sku.trim().toUpperCase(),
          size: row.size,
          colour: row.colour,
          stockQuantity: Number(row.stockQuantity),
          priceOverride:
            row.priceOverride !== '' && row.priceOverride !== null
              ? Number(row.priceOverride)
              : null,
          isActive: row.isActive,
        })),
        images: normalizedImages,
        fabricDetails,
        careInstructions,
        attributes,
        isFeatured,
        isNewArrival,
        isActive,
      };

      if (isEditing) {
        await updateAdminProduct(id, payload);
        toast.success('Product updated and synced with storefront');
      } else {
        await createAdminProduct(payload);
        toast.success('Product created and published to storefront');
      }

      savedSuccessfullyRef.current = true;
      sessionUploadedIdsRef.current.clear();
      invalidateProductsCache();
      invalidateCategoriesCache();
      navigate('/admin/products');
    } catch (err) {
      showFormError(err.message);
    } finally {
      setSubmitting(false);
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

  const pendingCount = images.filter((i) => i.kind === 'pending').length;

  return (
    <form onSubmit={handleSubmit} className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-muted-mocha hover:text-deep-chocolate"
          >
            <ArrowLeft size={13} /> Back to Products
          </Link>
          <h1 className="font-display text-3xl text-deep-chocolate mt-2">
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </h1>
        </div>

        <div className="flex gap-3">
          <Link to="/admin/products">
            <Btn type="button" variant="secondary">
              Cancel
            </Btn>
          </Link>
          <Btn type="submit" disabled={submitting || uploadingImages}>
            {submitting
              ? 'Saving…'
              : isEditing
                ? 'Save Changes'
                : 'Publish Product'}
          </Btn>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* 1. Basic Information */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-5">
        <h2 className="font-display text-xl text-deep-chocolate">
          Basic Information
        </h2>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Product Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Beige Chanderi Embroidered Kurti"
              className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
                Product SKU *
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => {
                  setSkuEdited(true);
                  setSku(e.target.value.toUpperCase());
                }}
                placeholder="LAA-KRT-002"
                className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm uppercase text-deep-chocolate outline-none focus:border-champagne-beige"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full rounded-xl border border-soft-sand px-3 py-2.5 text-sm text-deep-chocolate bg-white outline-none focus:border-champagne-beige"
              >
                <option value="">Select category…</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name} {!cat.isActive ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
            Description *
          </label>
          <textarea
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the silhouette, craft details, weave, and styling notes…"
            className="w-full rounded-xl border border-soft-sand px-4 py-3 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Selling Price (₹) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              placeholder="2890"
              className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
              Original / MRP Price (₹) *
            </label>
            <input
              type="number"
              min="0"
              required
              value={originalPrice}
              onChange={(e) => setOriginalPrice(e.target.value)}
              placeholder="3490"
              className="w-full rounded-xl border border-soft-sand px-4 py-2.5 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
            />
          </div>
        </div>

        {/* Merchandising Toggles */}
        <div className="pt-2 flex flex-wrap gap-6">
          <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-deep-chocolate">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-deep-chocolate"
            />
            Active (visible to customers)
          </label>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-deep-chocolate">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-deep-chocolate"
            />
            Featured Product
          </label>

          <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-deep-chocolate">
            <input
              type="checkbox"
              checked={isNewArrival}
              onChange={(e) => setIsNewArrival(e.target.checked)}
              className="h-4 w-4 accent-deep-chocolate"
            />
            New Arrival
          </label>
        </div>
      </section>

      {/* 2. Product Images (Cloudinary Integration) */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-deep-chocolate">
              Product Photographs (Cloudinary)
            </h2>
            <p className="text-xs text-muted-mocha mt-0.5">
              Select multiple images, preview, upload, reorder, replace, or remove.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              className="hidden"
              onChange={(e) => {
                handleSelectFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              className="hidden"
              onChange={handleReplaceImageFile}
            />

            <Btn
              type="button"
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={14} /> Select Images
            </Btn>

            {pendingCount > 0 && (
              <Btn
                type="button"
                variant="champagne"
                onClick={handleUploadPendingImages}
                disabled={uploadingImages}
              >
                <UploadCloud size={14} />
                {uploadingImages
                  ? 'Uploading…'
                  : `Upload Selected (${pendingCount})`}
              </Btn>
            )}
          </div>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            handleSelectFiles(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer rounded-2xl border-2 border-dashed border-champagne-beige/70 bg-warm-ivory/60 px-6 py-8 text-center hover:bg-soft-sand/30 transition-colors"
        >
          <UploadCloud size={26} className="mx-auto text-muted-mocha mb-2" />
          <p className="text-sm font-medium text-deep-chocolate">
            Drag & drop product photos here, or click to browse
          </p>
          <p className="text-xs text-muted-mocha mt-1">
            Supports JPG, PNG, WebP, AVIF (up to 50 MB per image)
          </p>
        </div>

        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {images.map((img, idx) => (
              <div
                key={img.publicId || img.tempId || idx}
                className={`rounded-xl border p-2.5 bg-warm-ivory/40 flex flex-col gap-2 ${
                  img.isPrimary ? 'border-deep-chocolate ring-1 ring-deep-chocolate' : 'border-soft-sand'
                }`}
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-soft-sand/40">
                  <SafeImage
                    src={img.thumbnailUrl || img.previewUrl || img.url}
                    alt={img.alt || `Product ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <span
                    className={`absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                      img.kind === 'pending'
                        ? 'bg-amber-100 text-amber-900'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {img.kind === 'pending' ? 'Ready to upload' : 'Uploaded'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(idx)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium ${
                      img.isPrimary
                        ? 'bg-deep-chocolate text-warm-ivory'
                        : 'bg-soft-sand/60 text-muted-mocha hover:text-deep-chocolate'
                    }`}
                    title="Set as primary image"
                  >
                    <Star size={11} />
                    {img.isPrimary ? 'Primary' : 'Main'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveImage(idx, -1)}
                      className="rounded-md border border-soft-sand p-1 text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                      title="Move left"
                    >
                      <ArrowLeft size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === images.length - 1}
                      onClick={() => moveImage(idx, 1)}
                      className="rounded-md border border-soft-sand p-1 text-muted-mocha hover:text-deep-chocolate disabled:opacity-30"
                      title="Move right"
                    >
                      <ArrowRight size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplaceIndex(idx);
                        replaceInputRef.current?.click();
                      }}
                      className="rounded-md border border-soft-sand p-1 text-muted-mocha hover:text-deep-chocolate"
                      title="Replace image"
                    >
                      <RefreshCw size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      className="rounded-md border border-soft-sand p-1 text-red-600 hover:bg-red-50"
                      title="Remove image"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Sizes, Colours & Per-Variant Stock */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-6">
        <h2 className="font-display text-xl text-deep-chocolate">
          Sizes, Colours & Variant Inventory
        </h2>

        {/* Sizes */}
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
            Available Sizes
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {Array.from(new Set([...SIZES_ORDER, ...selectedSizes])).map((sz) => {
              const active = selectedSizes.includes(sz);
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => toggleSize(sz)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-deep-chocolate text-warm-ivory border-deep-chocolate'
                      : 'border-soft-sand text-muted-mocha hover:border-deep-chocolate'
                  }`}
                >
                  {sz}
                </button>
              );
            })}

            <div className="flex items-center gap-1.5 ml-2">
              <input
                type="text"
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSize();
                  }
                }}
                placeholder="Custom size"
                className="w-28 rounded-full border border-soft-sand px-3 py-1.5 text-xs outline-none focus:border-champagne-beige"
              />
              <button
                type="button"
                onClick={handleAddCustomSize}
                className="rounded-full bg-soft-sand px-3 py-1.5 text-xs text-deep-chocolate hover:bg-champagne-beige"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* Colours */}
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
            Colours
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {BRAND_PALETTE.map((swatch) => {
              const active = selectedColours.some(
                (c) => c.name.toLowerCase() === swatch.name.toLowerCase()
              );
              return (
                <button
                  key={swatch.name}
                  type="button"
                  onClick={() => togglePaletteColour(swatch)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-deep-chocolate bg-soft-sand/60 font-medium text-deep-chocolate'
                      : 'border-soft-sand text-muted-mocha hover:border-champagne-beige'
                  }`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border border-deep-chocolate/20"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  {swatch.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              value={newColourHex}
              onChange={(e) => setNewColourHex(e.target.value)}
              aria-label="Pick custom colour swatch"
              title="Pick colour swatch"
              className="h-9 w-11 rounded-lg border border-soft-sand bg-white p-1 cursor-pointer"
            />
            <input
              ref={colourNameInputRef}
              type="text"
              value={newColourName}
              onChange={(e) => setNewColourName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomColour();
                }
              }}
              placeholder="Custom colour name (e.g., Sage Olive)"
              className="w-64 rounded-xl border border-soft-sand px-3 py-2 text-xs outline-none focus:border-champagne-beige"
            />
            <button
              type="button"
              onClick={handleAddCustomColour}
              className="inline-flex items-center gap-1 rounded-xl bg-soft-sand px-3.5 py-2 text-xs font-medium text-deep-chocolate hover:bg-champagne-beige"
            >
              <Plus size={13} /> Add Colour
            </button>
          </div>
          <p className="mt-1.5 text-[11px] text-muted-mocha">
            Pick a swatch, type a colour name, and press Enter or click Add Colour. Click a selected chip&apos;s dot to tweak its shade.
          </p>

          {selectedColours.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedColours.map((c) => (
                <span
                  key={c.name}
                  className="inline-flex items-center gap-2 rounded-full bg-warm-ivory border border-soft-sand px-3 py-1 text-xs text-deep-chocolate"
                >
                  <label
                    className="relative h-3.5 w-3.5 rounded-full border border-deep-chocolate/20 cursor-pointer overflow-hidden flex-shrink-0"
                    style={{ backgroundColor: c.hex }}
                    title={`Change swatch for ${c.name}`}
                  >
                    <input
                      type="color"
                      value={c.hex || '#301A0D'}
                      onChange={(e) =>
                        handleUpdateColourHex(c.name, e.target.value)
                      }
                      aria-label={`Change swatch for ${c.name}`}
                      className="sr-only"
                    />
                  </label>
                  {c.name}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedColours((prev) =>
                        prev.filter((item) => item.name !== c.name)
                      )
                    }
                    className="text-muted-mocha hover:text-deep-chocolate"
                    aria-label={`Remove colour ${c.name}`}
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Variant Matrix */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <p className="text-xs uppercase tracking-widest text-muted-mocha">
              Stock per Size / Colour ({variantRows.length} variants)
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                step="1"
                value={bulkStock}
                onChange={(e) => setBulkStock(e.target.value)}
                className="w-20 rounded-lg border border-soft-sand px-2.5 py-1 text-xs text-center"
              />
              <button
                type="button"
                onClick={applyBulkStock}
                className="rounded-lg bg-soft-sand px-3 py-1 text-xs font-medium text-deep-chocolate hover:bg-champagne-beige"
              >
                Set All Stock
              </button>
            </div>
          </div>

          {variantRows.length === 0 ? (
            <p className="text-sm text-muted-mocha py-4">
              Select at least one size and one colour above to generate variants.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-soft-sand">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-soft-sand/30 border-b border-soft-sand uppercase tracking-wider text-muted-mocha">
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 px-3">Colour</th>
                    <th className="py-2.5 px-3">Variant SKU</th>
                    <th className="py-2.5 px-3">Stock Qty</th>
                    <th className="py-2.5 px-3">Price Override (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-soft-sand/60">
                  {variantRows.map((row) => (
                    <tr key={row.key}>
                      <td className="py-2.5 px-3 font-medium text-deep-chocolate">
                        {row.size}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center gap-1.5 text-deep-chocolate">
                          <span
                            className="h-3 w-3 rounded-full border border-deep-chocolate/20"
                            style={{ backgroundColor: row.colour.hex }}
                          />
                          {row.colour.name}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="text"
                          value={row.sku}
                          onChange={(e) =>
                            updateVariantField(
                              row.key,
                              'sku',
                              e.target.value.toUpperCase()
                            )
                          }
                          className="w-44 rounded-lg border border-soft-sand px-2.5 py-1.5 uppercase outline-none focus:border-champagne-beige"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={row.stockQuantity}
                          onChange={(e) =>
                            updateVariantField(
                              row.key,
                              'stockQuantity',
                              Math.max(0, parseInt(e.target.value || '0', 10) || 0)
                            )
                          }
                          className="w-24 rounded-lg border border-soft-sand px-2.5 py-1.5 text-center font-medium outline-none focus:border-champagne-beige"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min="0"
                          value={row.priceOverride}
                          onChange={(e) =>
                            updateVariantField(
                              row.key,
                              'priceOverride',
                              e.target.value
                            )
                          }
                          placeholder="Default"
                          className="w-28 rounded-lg border border-soft-sand px-2.5 py-1.5 outline-none focus:border-champagne-beige"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* 4. Fabric, Care & Category Attributes */}
      <section className="rounded-2xl border border-soft-sand bg-white p-6 space-y-6">
        <h2 className="font-display text-xl text-deep-chocolate">
          Fabric, Care & Category Details
        </h2>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { key: 'fabric', label: 'Fabric', placeholder: 'e.g., Chanderi Silk Cotton' },
            { key: 'weave', label: 'Weave', placeholder: 'e.g., Handloom' },
            { key: 'lining', label: 'Lining', placeholder: 'e.g., Pure Mulmul Lining' },
            { key: 'transparency', label: 'Transparency', placeholder: 'e.g., Opaque' },
            { key: 'stretch', label: 'Stretch', placeholder: 'e.g., Non-stretch' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-1.5">
                {label}
              </label>
              <input
                type="text"
                value={fabricDetails[key]}
                onChange={(e) =>
                  setFabricDetails((prev) => ({
                    ...prev,
                    [key]: e.target.value,
                  }))
                }
                placeholder={placeholder}
                className="w-full rounded-xl border border-soft-sand px-3.5 py-2 text-sm text-deep-chocolate outline-none focus:border-champagne-beige"
              />
            </div>
          ))}
        </div>

        {/* Dynamic Category Attributes */}
        {selectedCategory?.attributeSchema?.length > 0 && (
          <div className="border-t border-soft-sand pt-5">
            <p className="text-xs uppercase tracking-widest text-muted-mocha mb-3">
              {selectedCategory.name} Attributes
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {selectedCategory.attributeSchema.map((attr) => (
                <div key={attr.key}>
                  <label className="block text-xs text-deep-chocolate font-medium mb-1.5">
                    {attr.label}
                  </label>
                  {attr.type === 'select' ? (
                    <select
                      value={attributes[attr.key] || ''}
                      onChange={(e) =>
                        setAttributes((prev) => ({
                          ...prev,
                          [attr.key]: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-soft-sand px-3 py-2 text-sm bg-white outline-none focus:border-champagne-beige"
                    >
                      <option value="">Select…</option>
                      {(attr.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : attr.type === 'multiselect' ? (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {(attr.options || []).map((opt) => {
                        const selected = Array.isArray(attributes[attr.key])
                          ? attributes[attr.key]
                          : [];
                        const active = selected.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setAttributes((prev) => {
                                const current = Array.isArray(prev[attr.key])
                                  ? prev[attr.key]
                                  : [];
                                const next = current.includes(opt)
                                  ? current.filter((item) => item !== opt)
                                  : [...current, opt];
                                return {
                                  ...prev,
                                  [attr.key]: next,
                                };
                              })
                            }
                            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                              active
                                ? 'border-deep-chocolate bg-deep-chocolate text-warm-ivory font-medium'
                                : 'border-soft-sand text-muted-mocha hover:border-deep-chocolate'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : attr.type === 'boolean' ? (
                    <label className="inline-flex items-center gap-2 text-sm text-muted-mocha mt-1">
                      <input
                        type="checkbox"
                        checked={Boolean(attributes[attr.key])}
                        onChange={(e) =>
                          setAttributes((prev) => ({
                            ...prev,
                            [attr.key]: e.target.checked,
                          }))
                        }
                        className="accent-deep-chocolate"
                      />
                      Yes
                    </label>
                  ) : (
                    <input
                      type="text"
                      value={attributes[attr.key] || ''}
                      onChange={(e) =>
                        setAttributes((prev) => ({
                          ...prev,
                          [attr.key]: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-soft-sand px-3.5 py-2 text-sm outline-none focus:border-champagne-beige"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Care Instructions */}
        <div className="border-t border-soft-sand pt-5">
          <label className="block text-xs uppercase tracking-widest text-muted-mocha mb-2">
            Care Instructions
          </label>
          <div className="flex flex-wrap gap-2 mb-3">
            {CARE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  if (!careInstructions.includes(preset)) {
                    setCareInstructions((prev) => [...prev, preset]);
                  }
                }}
                className="rounded-full border border-soft-sand px-3 py-1 text-xs text-muted-mocha hover:border-deep-chocolate hover:text-deep-chocolate"
              >
                + {preset}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mb-3">
            <input
              type="text"
              value={newCareLine}
              onChange={(e) => setNewCareLine(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCareLine();
                }
              }}
              placeholder="Add custom care instruction…"
              className="flex-1 rounded-xl border border-soft-sand px-3.5 py-2 text-sm outline-none focus:border-champagne-beige"
            />
            <Btn type="button" variant="secondary" onClick={handleAddCareLine}>
              Add
            </Btn>
          </div>

          {careInstructions.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {careInstructions.map((inst, idx) => (
                <li
                  key={idx}
                  className="inline-flex items-center gap-2 rounded-full bg-soft-sand/50 px-3 py-1 text-xs text-deep-chocolate"
                >
                  {inst}
                  <button
                    type="button"
                    onClick={() =>
                      setCareInstructions((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="text-muted-mocha hover:text-deep-chocolate"
                  >
                    <X size={12} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="flex justify-end gap-3">
        <Link to="/admin/products">
          <Btn type="button" variant="secondary">
            Cancel
          </Btn>
        </Link>
        <Btn type="submit" disabled={submitting || uploadingImages}>
          {submitting
            ? 'Saving…'
            : isEditing
              ? 'Save Changes'
              : 'Publish Product'}
        </Btn>
      </div>
    </form>
  );
};

export default AdminProductFormPage;

