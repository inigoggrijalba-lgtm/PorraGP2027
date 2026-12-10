// Analiza la hoja de un año de la porra (CSV) y devuelve GP, puntos y votos. No guarda nada.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { parseSeason } from "./parse.js";

Deno.serve(async (req: Request) => {
  try {
    const { season, csv } = await req.json();
    return Response.json({ ok: true, ...parseSeason(String(csv || ""), Number(season)) });
  } catch (err) {
    return Response.json({ ok: false, error: String(err) }, { status: 400 });
  }
});
