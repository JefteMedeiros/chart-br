using chart_br.Integrations.Aisweb;

namespace chart_br.Validation;

public static class ChartParameters
{
    public static List<string> Validate(string? icaoCode, string? especie, string? tipo)
    {
        var errors = new List<string>();

        if (string.IsNullOrWhiteSpace(icaoCode))
            errors.Add("icaoCode is required.");
        else if (icaoCode.Length != 4 || !icaoCode.All(char.IsAsciiLetter))
            errors.Add("icaoCode must contain exactly four letters.");

        if (string.IsNullOrWhiteSpace(especie))
            errors.Add("especie is required.");
        else if (!ChartTypes.TryGetAllowedTypes(especie, out var allowedTypes))
            errors.Add("especie must be IFR, VFR, or ROTA.");
        else if (tipo is not null && !allowedTypes.Contains(tipo))
            errors.Add($"Allowed tipo values for {especie.ToUpperInvariant()}: {string.Join(", ", allowedTypes)}.");

        return errors;
    }
}
