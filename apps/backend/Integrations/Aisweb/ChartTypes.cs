namespace chart_br.Integrations.Aisweb;

internal static class ChartTypes
{
    private static readonly Dictionary<string, IReadOnlySet<string>> TypesBySpecies =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["IFR"] = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "ADC", "AOC", "ARC", "ATCSMAC", "GMC", "IAC", "LC", "OTR",
                "PATC", "PDC", "SID", "STAR", "VAC"
            },
            ["VFR"] = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
            {
                "CAP", "CIAP", "CINAV", "CNAV", "CV", "REA", "REAST", "REH", "REUL", "WAC"
            },
            ["ROTA"] = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { "ENRC" }
        };

    public static bool TryGetAllowedTypes(string species, out IReadOnlySet<string> types)
        => TypesBySpecies.TryGetValue(species, out types!);
}
