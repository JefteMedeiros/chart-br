namespace chart_br.Validation;

public static class IcaoValidator
{
    public static string? Normalize(string? icaoCode) =>
        icaoCode?.Trim().ToUpperInvariant();

    public static string? Validate(string? icaoCode)
    {
        if (string.IsNullOrWhiteSpace(icaoCode))
            return "icaoCode is required.";

        if (icaoCode.Length != 4 || !icaoCode.All(char.IsAsciiLetter))
            return "icaoCode must contain exactly four letters.";

        return null;
    }
}
