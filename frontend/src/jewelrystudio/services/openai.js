/**
 * Client for Automated Jewelry Retouching & Banner Generation
 * Calls secure backend endpoint /api/openai/v1/images/edits
 * API key is handled strictly server-side and never exposed to the frontend.
 */

const STUDIO_API_URL = (process.env.NEXT_PUBLIC_STUDIO_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read uploaded image.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Verifies that the uploaded image actually contains jewelry before running generation.
 */
export async function verifyJewelryImage(imageBlob) {
  if (!imageBlob) {
    throw new Error('No image provided.');
  }

  const dataUrl = await blobToDataUrl(imageBlob);
  const resp = await fetch(`${STUDIO_API_URL}/api/openai/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      max_tokens: 10,
      temperature: 0,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Does this image contain any jewelry (such as a ring, necklace, pendant, earring, bracelet, bangle, chain, mangalsutra, anklet, nose pin, brooch, or gemstone piece)? Reply ONLY YES or NO.',
            },
            {
              type: 'image_url',
              image_url: { url: dataUrl, detail: 'low' },
            },
          ],
        },
      ],
    }),
  });

  if (!resp.ok) {
    // Do not block valid users if the quick check fails due to transient error
    return true;
  }

  const json = await resp.json().catch(() => null);
  const answer = (json?.choices?.[0]?.message?.content || '').trim().toUpperCase();
  if (answer && !answer.includes('YES')) {
    throw new Error('Jewelry image not found. Please upload a jewelry image.');
  }

  return true;
}

export async function editJewelryImage({
  imageBlob,
  model = 'gpt-image-2.6-sunburst',
  quality = 'medium',
  complexity = 'medium',
  aspectRatio = 1,
  backgroundType = 'transparent', // 'transparent' | 'white' | 'black'
  options = { removeBg: true, removeStand: true, straighten: false, enhance: false },
}) {
  let size = '1024x1024';
  if (aspectRatio >= 1.25) {
    size = '1536x1024';
  } else if (aspectRatio <= 0.8) {
    size = '1024x1536';
  }

  const directives = [
    'EXPERT JEWELRY CATALOG RETOUCHING TASK — INSPECT EVERY DETAIL WITH MICRO-LEVEL PERFECTION.',
    'CRITICAL COLOR & BOUNDARY SEPARATION: Carefully distinguish the jewelry from the background/stand, especially when red, maroon, burgundy, or dark gemstones, rubies, enamel, or beads share the exact same color as a red/maroon velvet mannequin bust or stand.',
    'NEVER confuse, erase, fade, or recolor any red/maroon stones, beads, or center details that belong to the jewelry — preserve 100% of every gemstone, diamond, ruby, emerald, polki, pearl, bead, string, hook, prong, and gold metal filigree/pattern PIXEL-IDENTICAL to the original image.',
  ];

  if (options.removeBg && options.removeStand) {
    directives.push(
      'REMOVE BACKGROUND & STAND: Isolate the jewelry completely. Remove BOTH the outer background (wall, cloth, table) AND the entire mannequin bust, neckform, velvet stand, display pins, acrylic clips, and holders.',
      'REMOVE CONNECTING ROPE: Completely remove any back connecting rope, dori, adjustable thread cord, tying string, or cord tassels attached to the necklace ends that tie around the neck. Keep exclusively the authentic precious metal and gemstone jewelry body itself, cleanly terminated at the natural end links or jewelry hooks.'
    );
  } else if (options.removeBg && !options.removeStand) {
    directives.push(
      'REMOVE OUTER BACKGROUND ONLY (KEEP STAND INTACT): Remove ONLY the outer room/wall/cloth background behind the mannequin bust/stand. DO NOT remove the mannequin bust, velvet stand, neckform, or display holder — keep the stand and the jewelry resting on it 100% intact.'
    );
  } else if (!options.removeBg && options.removeStand) {
    directives.push(
      'REMOVE STAND ONLY (KEEP BACKGROUND): Remove the mannequin bust, neckform, velvet stand, holder, and connecting rope (dori) completely, cleanly extending the existing outer background behind where the stand was.'
    );
  } else {
    directives.push(
      'KEEP BACKGROUND & STAND INTACT: Do NOT remove the background or the stand/mannequin.'
    );
  }

  if (options.straighten) {
    directives.push(
      'STRAIGHTEN: Subtly level and align the jewelry symmetrically without modifying any links, beads, or stones.'
    );
  } else {
    directives.push(
      'DO NOT STRAIGHTEN OR REPOSITION: Keep the exact original tilt, angle, scale, framing, and position of the jewelry in the image — do NOT rotate, center, zoom, or straighten it.'
    );
  }

  if (options.enhance) {
    directives.push('ENHANCE: Subtly sharpen focus slightly while preserving the exact natural metal grain, brushed texture, and real stone surface without smoothing or oversaturating.');
  } else {
    directives.push('DO NOT ALTER EXPOSURE OR SHARPNESS: Keep original lighting, contrast, and sharpness unchanged.');
  }

  directives.push(
    'RAW DSLR MACRO TEXTURE PRESERVATION (NO AI/CGI LOOK): DO NOT airbrush, smooth, polish, re-light, hyper-saturate, or re-render the metal or gemstones. Keep the exact raw, real-camera photographic texture of the original piece: preserve every natural brushed gold grain, tiny hand-crafted tool mark, micro-scratch, subtle patina, natural tonal variation (pale champagne to warm 22K gold), and matte-translucent mineral imperfections of the rubies, emeralds, and pearls 100% untouched. Preserve the exact hand-crafted bevels of punched cutouts rather than redrawing them as uniform vector shapes. Keep natural micro-shadows inside crevices exactly as photographed.',
    'REALISTIC DIAMONDS, POLKI & STONES (REMOVE OUTSIDE REFLECTIONS, KEEP INSIDE STRUCTURE IDENTICAL): Remove any distracting outside reflections (camera lens, phone, hand, room window, or stand/cloth reflections) from the surface of diamonds, polki, and gemstones, while keeping 100% of the stone’s internal structure, facet lines, cut geometry, and setting prongs EXACTLY the same. Keep all diamonds and faceted stones genuinely clear, deep, and crystalline — NEVER milky, cloudy, flat white, or opaque, and NEVER add blown-out white glare or artificial starbursts.',
    'COLOR-SPILL REMOVAL, CONTACT SEAMS & MATERIAL REALISM: Remove any red/maroon/colored velvet color bounce or cast absorbed onto the underside of gold bevels and white pearls, replacing it with neutral studio bounce so the piece does not look pasted on. Keep crisp micro-occlusion contact seams where metal prongs and kundan bezels grip each stone, maintain one consistent gold alloy tone across all center plates, side links, and hooks, preserve smooth 3D spherical light-to-shadow roll-off on pearls and gold beads (ghungroo), and keep the natural recessed depth contrast between smooth meenakari enamel and raised textured gold walls.'
  );

  if (options.removeStand) {
    directives.push(
      'CRISP BOTTOM PEARLS & ZERO BOTTOM SHADOWS: Completely remove ALL cast shadows, dark/brown/maroon velvet bleed, and smudged halos underneath and between the bottom dangling pearls, gold chains, and end beads. Every white pearl (moti), gold chain link, and tiny gold drop at the bottom edge must have razor-sharp, crisp, in-focus macro edges with zero blur, zero feathering, and clean separation in every tiny gap between pearls.'
    );
  }

  if (options.removeBg) {
    directives.push(
      'REMOVE ALL INNER GAPS & POCKETS BETWEEN LINKS/DROPS: Inspect EVERY tiny gap, V-shaped notch, enclosed pinhole, and crevice between adjacent beads, mango/paisley drops, filigree petals, chains, and prongs. Never leave leftover white, gray, pale-blue, or stand/cloth patches trapped inside the gaps between gold elements — replace every single gap cleanly with the target background.'
    );
    if (backgroundType === 'white') {
      directives.push(
        'BACKGROUND: Seamless solid pure white (#FFFFFF) commercial catalog background with zero leftover background fringes.'
      );
    } else if (backgroundType === 'black') {
      directives.push(
        'BACKGROUND: Seamless solid luxury pure dark/black (#111111) commercial studio background with zero muddy shadows.'
      );
    } else {
      directives.push(
        'BACKGROUND: Completely transparent background (empty alpha channel). Do NOT keep any cast shadows underneath. Do NOT add any white, gray, dark, or colored background, haze, glow, or halo around edges or inner gaps. Output a 100% pure clean cutout on transparent alpha.'
      );
    }
  }

  const finalPrompt = directives.join(' ');

  const ext = imageBlob?.type === 'image/webp' ? 'webp' : imageBlob?.type === 'image/jpeg' ? 'jpg' : 'png';
  const formData = new FormData();
  formData.append('image', imageBlob, `original_jewelry.${ext}`);
  formData.append('model', model);
  formData.append('prompt', finalPrompt);

  if (model.startsWith('gpt-image-')) {
    const validQuality = ['low', 'medium', 'high', 'auto'].includes(quality) ? quality : 'medium';
    formData.append('quality', validQuality);

    const validComplexity = ['low', 'medium', 'high'].includes(complexity) ? complexity : 'medium';
    formData.append('complexity', validComplexity);

    formData.append('size', size);
    if (options.removeBg && backgroundType === 'transparent') {
      formData.append('background', 'transparent');
    }
  }

  if (!imageBlob) {
    throw new Error('No image provided for editing.');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000);

  let response;
  try {
    response = await fetch(`${STUDIO_API_URL}/api/openai/v1/images/edits`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Image generation timed out. Please try again.');
    }
    throw new Error('Network error while contacting server. Please check your connection.');
  }
  clearTimeout(timeoutId);

  const rawText = await response.text();
  let data;
  try {
    data = rawText ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`Unexpected server response (${response.status}). Please try again.`);
  }

  if (!response.ok) {
    const message =
      data?.error?.message ||
      (response.status === 429
        ? 'Rate limit or quota exceeded. Please check OpenAI billing.'
        : `Request failed (${response.status}: ${response.statusText})`);
    throw new Error(message);
  }

  if (data?.data && data.data.length > 0) {
    const item = data.data[0];
    const imageUrl = item.b64_json
      ? `data:image/png;base64,${item.b64_json}`
      : item.url;

    if (!imageUrl) {
      throw new Error('OpenAI returned an empty image.');
    }

    return {
      url: imageUrl,
      created: data.created,
      model,
      size,
    };
  }

  throw new Error('No image returned by server.');
}
