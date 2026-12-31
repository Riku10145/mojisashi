// stopped-by: local/imports
import { dynamic } from "@solidjs/web";

const Script = dynamic(() => "script");
export const Leak = () => <Script />;
