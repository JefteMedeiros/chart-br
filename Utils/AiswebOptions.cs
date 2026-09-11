using System.ComponentModel.DataAnnotations;

namespace chart_br.Utils;

public class AiswebOptions
{
    [Required]
    public string BaseUrl { get; set; }
    [Required]
    public string ApiKey { get; set; }
    [Required]
    public string ApiPass { get; set; }
}