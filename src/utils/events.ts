import { type CollectionEntry } from 'astro:content';

export const hasAnnotationsForFile = (
  annotationSets: CollectionEntry<'annotations'>[],
  file: string
) =>
  annotationSets.some(
    (set) => set.data.source_id === file && set.data.annotations.length > 0
  );

export const getCaptionSets = async (
  event: CollectionEntry<'events'>,
  file: string,
  annotationSets: CollectionEntry<'annotations'>[]
) => {
  let captionSets: { url: string; label: string }[];

  const eventCaptionSet = event.data.audiovisual_files[file]?.caption_set;

  if (eventCaptionSet) {
    captionSets = eventCaptionSet.map((s: any) => {
      const set = annotationSets.find((set) => set.id === s.annotation_page_id);
      return {
        url: `${import.meta.env.BASE_URL}${s.annotation_page_id}.vtt`,
        label: set?.data.set || '',
      };
    });
  } else {
    captionSets = [];
  }

  return captionSets;
};

export const getTabEntries = (event: CollectionEntry<'events'>) => {
  const av_file_ids =
    event.data?.av_file_order || Object.keys(event.data?.audiovisual_files);

  return av_file_ids.map((uuid) => ({
    title: event.data.audiovisual_files[uuid].label,
    uuid,
  }));
};
