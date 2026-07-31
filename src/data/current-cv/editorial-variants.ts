import variants from './alexandria-editorial-variants.json';
import { AlexandriaEditorialVariantsSchema } from '../../domain/schemas.ts';

export const alexandriaEditorialVariants = AlexandriaEditorialVariantsSchema.parse(variants);

export type AlexandriaEditorialVariants = typeof alexandriaEditorialVariants;
