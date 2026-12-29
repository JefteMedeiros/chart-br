using chart_br.Validation;

namespace chart_br.Tests.Validation;

public class ChartParametersTests
{
    [Theory]
    [InlineData("SBGR", "IFR", null)]
    [InlineData("SBGR", "IFR", "IAC")]
    [InlineData("SBGR", "VFR", "WAC")]
    [InlineData("SBGR", "ROTA", "ENRC")]
    [InlineData("SBGR", "ifr", "sid")]
    public void Validate_ValidParameters_ReturnsNoErrors(string icaoCode, string especie, string? tipo)
    {
        var errors = ChartParameters.Validate(icaoCode, especie, tipo);

        Assert.Empty(errors);
    }

    [Fact]
    public void Validate_MissingIcaoAndSpecies_ReturnsBothErrors()
    {
        var errors = ChartParameters.Validate(null, null, null);

        Assert.Equal(2, errors.Count);
        Assert.Contains("O código ICAO é obrigatório.", errors);
        Assert.Contains("O parâmetro 'especie' é obrigatório.", errors);
    }

    [Fact]
    public void Validate_UnsupportedSpecies_ReturnsSpeciesError()
    {
        var errors = ChartParameters.Validate("SBGR", "INVALID", null);

        var error = Assert.Single(errors);
        Assert.Equal("O parâmetro 'especie' deve ser IFR, VFR ou ROTA.", error);
    }

    [Theory]
    [InlineData("IFR", "ENRC")]
    [InlineData("VFR", "IAC")]
    [InlineData("ROTA", "ADC")]
    public void Validate_DisallowedTipoForSpecies_ReturnsAllowedTypesError(string especie, string tipo)
    {
        var errors = ChartParameters.Validate("SBGR", especie, tipo);

        var error = Assert.Single(errors);
        Assert.StartsWith($"Valores permitidos para 'tipo' em {especie}:", error);
    }
}
