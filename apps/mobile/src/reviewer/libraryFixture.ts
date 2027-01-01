// Test-only setup. Production receives this payload from the authenticated function.
import { lessonData } from '../../../../supabase/functions/pabantay-reviewer-library/lessons';
import { practice, accepted } from '../../../../supabase/functions/pabantay-reviewer-library/practice';
import { scenarios } from '../../../../supabase/functions/pabantay-reviewer-library/scenarios';
import { setLibrary } from './decks';

setLibrary({ lessonData, practice, accepted, scenarios });
