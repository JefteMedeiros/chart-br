namespace chart_br.Validation;

public static class MetarParameters
{
    public static List<string> Validate(string? icaoCode)
    {
        var errors = new List<string>();

        if (string.IsNullOrWhiteSpace(icaoCode))
            errors.Add("icaoCode is required.");
        else if (icaoCode.Length != 4 || !icaoCode.All(char.IsAsciiLetter))
            errors.Add("icaoCode must contain exactly four letters.");

        return errors;
    }
}
