namespace chart_br.Validation;

public static class IcaoValidator
{
    public static string? Normalize(string? icaoCode) =>
        icaoCode?.Trim().ToUpperInvariant();

    public static string? Validate(string? icaoCode)
    {
        if (string.IsNullOrWhiteSpace(icaoCode))
            return "O código ICAO é obrigatório.";

        if (icaoCode.Length != 4 || !icaoCode.All(char.IsAsciiLetter))
            return "O código ICAO deve conter exatamente quatro letras.";

        return null;
    }
}
