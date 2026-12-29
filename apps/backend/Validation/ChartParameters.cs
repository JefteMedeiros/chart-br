using chart_br.Integrations.Aisweb;

namespace chart_br.Validation;

public static class ChartParameters
{
    public static List<string> Validate(string? icaoCode, string? especie, string? tipo)
    {
        var errors = new List<string>();

        if (IcaoValidator.Validate(icaoCode) is { } icaoError)
            errors.Add(icaoError);

        if (string.IsNullOrWhiteSpace(especie))
            errors.Add("O parâmetro 'especie' é obrigatório.");
        else if (!ChartTypes.TryGetAllowedTypes(especie, out var allowedTypes))
            errors.Add("O parâmetro 'especie' deve ser IFR, VFR ou ROTA.");
        else if (tipo is not null && !allowedTypes.Contains(tipo))
            errors.Add($"Valores permitidos para 'tipo' em {especie.ToUpperInvariant()}: {string.Join(", ", allowedTypes)}.");

        return errors;
    }
}
